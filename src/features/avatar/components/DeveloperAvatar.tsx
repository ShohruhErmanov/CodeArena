import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Vector3, type Camera, type Group, type MeshStandardMaterial, type Scene, type WebGLRenderer } from "three";
import { horizontalSpeed } from "@/features/character/controllers/characterController";
import { HEAD_HEIGHT, recordClip, type CharacterRuntime } from "@/features/character/runtime";
import { createBodyLean, stepBodyLean, type BodyLean } from "@/features/character/visual/bodyLean";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { cameraFadeOpacity } from "@/features/character/visual/cameraFade";
import type { AvatarDetail } from "../assets";
import { AvatarAnimator } from "../animations/AvatarAnimator";
import { FootLock } from "../animations/footLock";
import { applyDriverPose, findDriverBones, releaseHands, showHead, type DriverBones } from "@/features/vehicles/avatar/driverPose";
import { useVehicleStore } from "@/features/vehicles/store";
import { addLamplight } from "@/three/materials/climateMaterial";
import { useDressedAvatar } from "../model/useDressedAvatar";

interface DeveloperAvatarProps {
  runtime: CharacterRuntime;
  detail: AvatarDetail;
  castShadow: boolean;
  /** When false the pose freezes (tour mode renders on demand). */
  animate: boolean;
  /** Keeps the clips but drops the extra body lean. */
  reducedMotion: boolean;
  onLoaded?: () => void;
}

const head = new Vector3();

/** Slower than this the body is at rest and a foot left out of place steps under it, m/s. */
const STANDING_SPEED = 0.15;

/** Seconds of animation before the dissolve shaders are prepared; by then lights and environment are in place. */
const WARM_UP_AFTER = 1.5;

function setOpacity(materials: ReadonlyMap<string, MeshStandardMaterial>, opacity: number, hashed = opacity < 1): void {
  for (const material of materials.values()) {
    // Hashed alpha keeps depth writing, so hair, eyes and clothes still hide each other mid-fade.
    if (material.alphaHash !== hashed) {
      material.alphaHash = hashed;
      material.needsUpdate = true;
    }
    material.opacity = opacity;
  }
}

/** Compiles the dissolve variant ahead of time, so the first wall does not stall a frame. */
function warmUpDissolve(gl: WebGLRenderer, scene: Scene, camera: Camera, model: Group, materials: ReadonlyMap<string, MeshStandardMaterial>): void {
  setOpacity(materials, 1, true);
  gl.compile(model, camera, scene);
  setOpacity(materials, 1);
}

function headDistance(model: Group, camera: Camera): number {
  return head.setFromMatrixPosition(model.matrixWorld).setY(head.y + HEAD_HEIGHT).distanceTo(camera.position);
}

function applyLean(model: Group, lean: BodyLean | null): void {
  model.rotation.set(lean?.pitch ?? 0, 0, lean?.roll ?? 0);
}

/** The eyes go where the body is about to turn: a little in the neck, more in the head. */
function applyLook(bones: DriverBones, look: number): void {
  bones.neck.rotateY(look * 0.4);
  bones.head.rotateY(look * 0.6);
}

/**
 * The rigged developer. Suspends while the GLB loads (wrap in Suspense + an
 * error boundary). Each instance gets:
 * - an AvatarBody: its own skeleton, its own materials and the chosen clothes as one mesh per material,
 * - an AvatarAnimator (mixer + state machine) fed from the character runtime,
 * - a FootLock that keeps the standing foot in place through turns, starts and stops,
 * - a slight lean into turns and starts, and a dissolve when a wall pushes the camera into it.
 */
export function DeveloperAvatar({ runtime, detail, castShadow, animate, reducedMotion, onLoaded }: DeveloperAvatarProps) {
  const { body, clips, wardrobe } = useDressedAvatar(detail, castShadow);
  const { root: model, materials } = body;

  // The animator is created by the effect, not memoised: StrictMode (and fast refresh) run
  // effects mount → cleanup → mount while memoised values survive, so a memoised animator
  // would be disposed and then reused. Each mount gets its own; cleanup disposes exactly it.
  const animator = useRef<AvatarAnimator | null>(null);
  useEffect(() => {
    const instance = new AvatarAnimator(model, clips);
    animator.current = instance;
    onLoaded?.();
    return () => {
      instance.dispose();
      if (animator.current === instance) animator.current = null;
    };
  }, [model, clips, onLoaded]);

  useLayoutEffect(() => {
    for (const material of materials.values()) addLamplight(material, true);
  }, [materials]);

  const bones = useRef<DriverBones | null>(null);
  const feet = useRef<FootLock | null>(null);
  useEffect(() => {
    bones.current = findDriverBones(model);
    feet.current = FootLock.for(model);
  }, [model]);

  const lean = useRef<BodyLean | null>(null);
  const opacity = useRef(1);
  const warmUpIn = useRef(WARM_UP_AFTER);
  const warmRoom = useRef<string | null>(null);
  // Tour mode draws the avatar but stops updating it: leave it standing, upright and solid.
  useEffect(() => {
    if (animate) return;
    animator.current?.settle();
    feet.current?.reset();
    lean.current = null;
    applyLean(model, null);
    opacity.current = 1;
    setOpacity(materials, 1);
  }, [animate, model, materials]);

  useFrame(({ camera, gl, scene }, delta) => {
    const instance = animator.current;
    if (!animate || !instance) return;
    const dt = Math.min(delta, 0.1);
    const c = runtime.character;
    const speed = horizontalSpeed(c);
    const clip = instance.update(dt, {
      grounded: c.grounded,
      speed,
      verticalSpeed: c.vy,
      airTime: c.airTime,
      landTimer: c.landTimer,
    });
    recordClip(runtime, clip);

    // In a car: the driver posture (IK to pedals, wheel, handle) goes on top of the clip just played.
    const driving = runtime.vehiclePose;
    if (driving && bones.current) {
      lean.current = null;
      feet.current?.reset();
      applyLean(model, null);
      model.updateWorldMatrix(true, true);
      applyDriverPose(bones.current, driving);
    } else if (reducedMotion) {
      lean.current = null;
    } else {
      lean.current ??= createBodyLean({ speed, yaw: c.yaw });
      stepBodyLean(lean.current, { speed, yaw: c.yaw, grounded: c.grounded }, dt);
    }
    if (!driving) {
      applyLean(model, null);
      feet.current?.measure([instance.footDown("left"), instance.footDown("right")], clip === "Idle" && speed < STANDING_SPEED, dt);
    }
    applyLean(model, lean.current);
    if (!driving) {
      feet.current?.apply(lean.current !== null);
      if (bones.current) {
        if (lean.current) applyLook(bones.current, lean.current.look);
        releaseHands(bones.current);
      }
    }

    // An office has other lights and so needs its own shaders: prepare them while its door is still dark.
    const { insideId, phase } = useInteriorStore.getState();
    if (phase === "opening" && warmRoom.current !== insideId) {
      warmRoom.current = insideId;
      if (insideId) warmUpIn.current = Number.EPSILON;
    }
    if (warmUpIn.current > 0) {
      warmUpIn.current -= dt;
      if (warmUpIn.current <= 0 && opacity.current === 1) warmUpDissolve(gl, scene, camera, model, materials);
    }
    const near = cameraFadeOpacity(headDistance(model, camera));
    // The cockpit camera looks out of the driver's eyes: only the head goes, so the arms stay on the steering wheel.
    const firstPerson = driving !== null && near < 1 && useVehicleStore.getState().camera === "cockpit";
    if (bones.current) showHead(bones.current, !firstPerson);
    const nextOpacity = firstPerson ? 1 : near;
    if (nextOpacity !== opacity.current) {
      opacity.current = nextOpacity;
      setOpacity(materials, nextOpacity);
    }
  });

  return (
    <>
      <primitive object={model} dispose={null} />
      {wardrobe}
    </>
  );
}
