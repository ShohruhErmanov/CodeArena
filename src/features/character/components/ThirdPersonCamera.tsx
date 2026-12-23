import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { Vector3, type Group } from "three";
import { cameraRules, playerWorld } from "@/features/company-interiors/systems/interiorState";
import { clampPitch, computeFollowCamera, dampFactor } from "../camera/followCamera";
import { useCameraStore } from "../camera/cameraStore";
import { capturePointer, releasePointer } from "@/lib/pointer";
import { groundHeightAt, type CollisionWorld } from "../physics/collision";
import { orbitCamera, recordCameraCanvas, recordCameraDistance, setCameraNear, type CharacterRuntime } from "../runtime";

interface ThirdPersonCameraProps {
  runtime: CharacterRuntime;
  world: CollisionWorld;
  /** The avatar's (interpolated) scene node: the camera follows what is drawn. */
  targetRef: RefObject<Group | null>;
  reducedMotion: boolean;
}

const ORBIT_SPEED = 0.0055; // radians per pixel
const PINCH_SPEED = 0.02; // metres per pixel of pinch change

/**
 * Follow camera:
 * - mouse/touch drag orbits (yaw/pitch), wheel or pinch zooms (persisted distance),
 * - smooth exponential follow; snaps in faster when a building blocks the view,
 * - never below the ground or inside a building (ray test in computeFollowCamera).
 * The first frame starts from wherever the camera already is, so switching from
 * the tour camera eases over instead of cutting. On a replaced canvas it starts
 * behind the avatar: the visitor was already walking there.
 */
export function ThirdPersonCamera({ runtime, world, targetRef, reducedMotion }: ThirdPersonCameraProps) {
  const camera = useThree((s) => s.camera);
  const element = useThree((s) => s.gl.domElement);
  const lookAt = useRef<Vector3 | null>(null);
  const lastWorld = useRef(world);
  const desired = useRef(new Vector3());
  const feet = useRef<[number, number, number]>([0, 0, 0]);

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDistance = 0;
    const previousTouchAction = element.style.getPropertyValue("touch-action");
    element.style.setProperty("touch-action", "none"); // the game area handles its own gestures; the page does not scroll from here

    const sensitivity = () => useCameraStore.getState().sensitivity;

    const onDown = (event: PointerEvent) => {
      capturePointer(element, event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchDistance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      }
    };
    const onMove = (event: PointerEvent) => {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        orbitCamera(runtime, -dx * ORBIT_SPEED * sensitivity(), dy * ORBIT_SPEED * sensitivity(), clampPitch);
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        const store = useCameraStore.getState();
        store.setFollowDistance(store.followDistance - (distance - pinchDistance) * PINCH_SPEED);
        pinchDistance = distance;
      }
    };
    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      releasePointer(element, event.pointerId);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const store = useCameraStore.getState();
      store.setFollowDistance(store.followDistance * (1 + Math.sign(event.deltaY) * 0.1));
    };
    const onContextMenu = (event: Event) => event.preventDefault();

    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onUp);
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("contextmenu", onContextMenu);
    return () => {
      element.style.setProperty("touch-action", previousTouchAction);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onUp);
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("contextmenu", onContextMenu);
    };
  }, [element, runtime]);

  useFrame((_, delta) => {
    const node = targetRef.current;
    if (!node) return;
    const dt = Math.min(delta, 0.1);
    feet.current[0] = node.position.x;
    feet.current[1] = node.position.y;
    feet.current[2] = node.position.z;

    const { config, pullIn, near } = cameraRules();
    const surroundings = playerWorld(world);
    // A practice office (the only world with `indoor` passed in here) sets a near plane of its own while it is shown.
    if (!world.indoor) setCameraNear(camera, near);
    const result = computeFollowCamera(feet.current, runtime.cameraYaw, runtime.cameraPitch, useCameraStore.getState().followDistance, surroundings, config);
    recordCameraDistance(runtime, result.distance);
    desired.current.set(...result.position);
    if (!lookAt.current && recordCameraCanvas(runtime, element)) camera.position.copy(desired.current);
    // Into or out of a room: start behind the player, not on the other side of the wall.
    if (lastWorld.current.indoor !== world.indoor) {
      camera.position.copy(desired.current);
      lookAt.current = null;
    }
    lastWorld.current = world;

    // Pull in fast when obstructed (never show the inside of a wall); otherwise ease.
    const followRate = reducedMotion ? 30 : result.obstructed ? pullIn : Math.min(pullIn, 10);
    camera.position.lerp(desired.current, dampFactor(followRate, dt));
    // The eased position can lag below the clamped target while descending: re-clamp to the terrain.
    const floor = groundHeightAt(surroundings, camera.position.x, camera.position.z, result.target[1]) + config.clearance;
    if (camera.position.y < floor) camera.position.setY(floor);

    if (!lookAt.current) {
      lookAt.current = new Vector3(...result.target);
    } else {
      lookAt.current.x += (result.target[0] - lookAt.current.x) * dampFactor(18, dt);
      lookAt.current.z += (result.target[2] - lookAt.current.z) * dampFactor(18, dt);
      // Softer vertically so jumps do not jolt the view.
      lookAt.current.y += (result.target[1] - lookAt.current.y) * dampFactor(reducedMotion ? 18 : 7, dt);
    }
    camera.lookAt(lookAt.current);
  });

  return null;
}
