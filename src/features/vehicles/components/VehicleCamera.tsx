import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Matrix4, Vector3, type Camera, type PerspectiveCamera } from "three";
import { capturePointer, releasePointer } from "@/lib/pointer";
import { computeFollowCamera, dampFactor, type FollowCameraConfig } from "@/features/character/camera/followCamera";
import { raycastColliders, type CollisionWorld } from "@/features/character/physics/collision";
import { SEAT_RECLINE } from "../avatar/driverPose";
import { carBodyMatrix, driver, getVehicle, toWorld } from "../runtime";
import { useVehicleStore } from "../store";

/** Chase camera around the car: further and higher than the walking camera. */
const CHASE: FollowCameraConfig = { pivotHeight: 1.25, minDistance: 3.5, maxDistance: 13, minPitch: -0.05, maxPitch: 0.9, clearance: 0.35 };
const CHASE_TALL: FollowCameraConfig = { ...CHASE, pivotHeight: 1.6 };
/** Cars longer than this sedan are watched from proportionally further away, taller ones from higher up. */
const CHASE_LENGTH = 4.6;
const ORBIT_SPEED = 0.005;

const body = new Matrix4();
const look = new Vector3();
const desired = new Vector3();
const desiredLook = new Vector3();
const dir = new Vector3();

/** The cabin is closer than the city camera's near plane: lower it (and widen the view) only in the cockpit. */
const COCKPIT_LENS = { near: 0.05, fov: 64 };

/** The driver looks a little down: the road stays in the upper half, the wheel and the hands in the lower. */
const COCKPIT_PITCH = -0.25;

function setLens(camera: Camera, lens: { near: number; fov: number }): void {
  const c = camera as PerspectiveCamera;
  if (!c.isPerspectiveCamera || (c.near === lens.near && c.fov === lens.fov)) return;
  c.near = lens.near;
  c.fov = lens.fov;
  c.updateProjectionMatrix();
}

/**
 * Camera while seated. C cycles third-person → cockpit (cars with a cabin) → cinematic. Every mode eases from
 * where the camera is, so switching never jumps. Third person reuses the walking camera's collision test
 * (computeFollowCamera) so it never shows the inside of a wall; drag orbits, the wheel zooms, and the view
 * drifts back behind the car once it moves.
 */
export function VehicleCamera({ world, reducedMotion }: { world: CollisionWorld; reducedMotion: boolean }) {
  const camera = useThree((s) => s.camera);
  const element = useThree((s) => s.gl.domElement);
  const orbit = useRef({ yaw: 0, pitch: 0.28, distance: 7, dragging: false, look: 0, cinematic: 0, road: 0 });
  const lookAt = useRef(new Vector3());
  const started = useRef(false);
  /** Seconds since the camera mode last changed: eases into a new mode, then the cockpit rides rigidly. */
  const sinceSwitch = useRef(0);
  const lastMode = useRef<string | null>(null);
  const cityLens = useRef<{ near: number; fov: number } | null>(null);

  useEffect(() => {
    const c = camera as PerspectiveCamera;
    cityLens.current = { near: c.near, fov: c.fov };
    return () => {
      if (cityLens.current) setLens(camera, cityLens.current);
    };
  }, [camera]);

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number }>();
    const onDown = (e: PointerEvent) => {
      capturePointer(element, e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      orbit.current.dragging = true;
    };
    const onMove = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const o = orbit.current;
      if (useVehicleStore.getState().camera === "cockpit") {
        o.look = Math.max(-1.6, Math.min(1.6, o.look - dx * ORBIT_SPEED));
      } else {
        o.yaw -= dx * ORBIT_SPEED;
        o.pitch = Math.max(CHASE.minPitch, Math.min(CHASE.maxPitch, o.pitch + dy * ORBIT_SPEED));
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      releasePointer(element, e.pointerId);
      if (pointers.size === 0) orbit.current.dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const o = orbit.current;
      o.distance = Math.max(CHASE.minDistance, Math.min(CHASE.maxDistance, o.distance * (1 + Math.sign(e.deltaY) * 0.1)));
    };
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onUp);
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onUp);
      element.removeEventListener("wheel", onWheel);
    };
  }, [element]);

  useFrame((_, delta) => {
    const car = getVehicle(driver.machine.vehicleId);
    if (!car) return;
    const dt = Math.min(delta, 0.1);
    const mode = useVehicleStore.getState().camera;
    const { state, spec, view } = car;
    const o = orbit.current;
    carBodyMatrix(view, body);
    if (lastMode.current !== mode) {
      lastMode.current = mode;
      sinceSwitch.current = 0;
    }
    sinceSwitch.current += dt;
    if (cityLens.current) setLens(camera, mode === "cockpit" ? COCKPIT_LENS : cityLens.current);

    let rate: number;
    if (mode === "cockpit") {
      // Eye a little above and ahead of the hips; look ahead along the car, turned by drag.
      // The driver's eyes: above the reclined hips, a little behind them (see SEAT_RECLINE in driverPose).
      // The player character's eyes sit 0.70 m above its hips, about 0.66 m reclined in the seat.
      const back = (spec.recline ?? SEAT_RECLINE) - SEAT_RECLINE;
      toWorld(body, [spec.hip[0], spec.hip[1] + 0.66 - back * 0.21, spec.hip[2] - 0.05 - back * 0.35], desired);
      const yaw = view.yaw + o.look;
      dir.set(Math.sin(yaw), COCKPIT_PITCH, Math.cos(yaw));
      desiredLook.copy(desired).add(dir);
      if (!o.dragging) o.look *= 1 - dampFactor(1.5, dt);
      // Subtle road shake with speed (smooth, not per-frame noise), a jolt on impact; none with reduced motion.
      if (!reducedMotion) {
        o.road += dt * (4 + Math.abs(state.speed) * 0.6);
        const amount = Math.min(1, Math.abs(state.speed) / 30) * 0.003 + (state.sinceImpact < 0.3 ? state.impact * 0.02 * (1 - state.sinceImpact / 0.3) : 0);
        desired.y += amount * (Math.sin(o.road * 2.1) * 0.6 + Math.sin(o.road * 3.7) * 0.4);
      }
      rate = 25;
    } else if (mode === "cinematic") {
      // A slow orbit low around the car, kept outside walls.
      o.cinematic += dt * (reducedMotion ? 0 : 0.18);
      const angle = view.yaw + Math.PI * 0.75 + o.cinematic;
      toWorld(body, [0, 0.9, 0], desiredLook);
      dir.set(Math.sin(angle), 0.18, Math.cos(angle)).normalize();
      const hit = raycastColliders(world, [desiredLook.x, desiredLook.y, desiredLook.z], [dir.x, dir.y, dir.z], 8);
      desired.copy(desiredLook).addScaledVector(dir, Math.max(2.5, Math.min(7.5, hit - 0.4)));
      rate = 3;
    } else {
      // Chase: behind the car unless the player is orbiting; drifts back behind once moving.
      if (!o.dragging && Math.abs(state.speed) > 1.5) o.yaw *= 1 - dampFactor(1.2, dt);
      const result = computeFollowCamera([view.x, view.y, view.z], view.yaw + Math.PI + o.yaw, o.pitch, o.distance * Math.max(0.9, spec.length / CHASE_LENGTH), world, spec.height > 1.6 ? CHASE_TALL : CHASE);
      desired.set(...result.position);
      desiredLook.set(...result.target);
      rate = result.obstructed ? 20 : 6;
    }

    if (!started.current) {
      // Start from what the camera already looks at, so taking over from the walking camera does not cut.
      started.current = true;
      camera.getWorldDirection(dir);
      lookAt.current.copy(camera.position).addScaledVector(dir, camera.position.distanceTo(desiredLook));
    }
    // The cockpit camera is part of the car once the switch has eased in: following it with a lag would leave the
    // eye behind the seat at speed. The outside cameras keep their damping.
    const rigid = mode === "cockpit" && sinceSwitch.current > 0.35;
    if (rigid || reducedMotion) camera.position.copy(desired);
    else camera.position.lerp(desired, dampFactor(rate, dt));
    look.copy(desiredLook);
    if (rigid || reducedMotion) lookAt.current.copy(look);
    else lookAt.current.lerp(look, dampFactor(mode === "cockpit" ? 30 : 10, dt));
    camera.lookAt(lookAt.current);
  });

  return null;
}
