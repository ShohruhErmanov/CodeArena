import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { CanvasTexture, CubicBezierCurve3, MathUtils, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Vector3, type Group, type Mesh } from "three";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { computeFollowCamera, dampFactor } from "@/features/character/camera/followCamera";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { HEAD_HEIGHT, recordCameraCanvas, type CharacterRuntime } from "@/features/character/runtime";
import { useDisposables } from "@/three/utils/useDisposables";
import type { Computer } from "./computers";
import { useComputerStore, type ComputerPhase } from "./computerStore";
import { flightTime, gaze, glide, screenPose, setPath, unwrap, type Glide } from "./flight";
import { computerPicture } from "./picture";

/** A frame after a stall moves the camera no farther than this one would, seconds. */
const MAX_FRAME = 1 / 30;
const RETURN_TIME = 1.25;

interface ComputerCameraProps {
  computer: Computer;
  runtime: CharacterRuntime;
  world: CollisionWorld;
  targetRef: RefObject<Group | null>;
  reducedMotion: boolean;
}

/** Everything the flight changes per frame. Its vectors are made once. */
class Flight {
  readonly curve = new CubicBezierCurve3();
  readonly start = new Vector3();
  readonly startAim = new Vector3();
  readonly head = new Vector3();
  readonly end = new Vector3();
  readonly aim = new Vector3();
  readonly look = new Vector3();
  readonly follow = new Vector3();
  progress = 0;
  speed = 0;
  time = 0;
  turn = 0;
  leg: Glide = { from: 0, speed: 0, to: 0, duration: 1 };
  phase: ComputerPhase = "idle";
  started = false;
  viewport = "";
}

const yawOf = (v: Vector3) => Math.atan2(v.x, v.z);
const pitchOf = (v: Vector3) => Math.asin(MathUtils.clamp(v.y / (v.length() || 1), -1, 1));

/** Where the follow camera would be now: the flight starts and ends there, whatever the player does meanwhile. */
function trackStart(f: Flight, runtime: CharacterRuntime, world: CollisionWorld, node: Group, rate: number): void {
  const { x, y, z } = node.position;
  const { position, target } = computeFollowCamera([x, y, z], runtime.cameraYaw, runtime.cameraPitch, useCameraStore.getState().followDistance, world);
  f.head.set(x, y + HEAD_HEIGHT, z);
  f.start.lerp(f.follow.set(...position), rate);
  f.startAim.lerp(f.follow.set(...target).sub(f.look.set(...position)).normalize(), rate);
}

function trackScreen(f: Flight, computer: Computer, camera: PerspectiveCamera, element: HTMLCanvasElement): void {
  const key = `${window.innerWidth}:${window.innerHeight}:${element.clientWidth}:${element.clientHeight}`;
  if (key === f.viewport) return;
  f.viewport = key;
  const canvas = element.getBoundingClientRect();
  const pose = screenPose(computer, { window: { width: window.innerWidth, height: window.innerHeight }, canvas, fov: camera.fov });
  f.end.copy(pose.position);
  f.aim.copy(pose.aim);
}

/** Begins a leg when the phase changes: to the screen, or back from wherever the camera is. */
function startLeg(f: Flight, phase: ComputerPhase, reducedMotion: boolean): void {
  f.phase = phase;
  f.time = 0;
  const to = phase === "leaving" ? 0 : 1;
  const turn = unwrap(yawOf(f.look.copy(f.aim).sub(f.start)) - yawOf(f.startAim), 0);
  const duration = to === 0 ? Math.max(0.6, RETURN_TIME * f.progress) : flightTime(f.start.distanceTo(f.end), turn);
  f.leg = { from: f.progress, speed: f.speed, to, duration: reducedMotion ? 0.01 : duration };
}

function place(f: Flight, camera: PerspectiveCamera, computer: Computer): void {
  setPath(f.curve, f.start, f.head, computer, f.end);
  f.curve.getPoint(f.progress, camera.position);
  f.look.copy(f.aim).sub(camera.position);
  const eye = gaze(f.progress);
  const from = yawOf(f.startAim);
  f.turn = unwrap(yawOf(f.look) - from, f.turn);
  const yaw = from + f.turn * eye;
  const pitch = MathUtils.lerp(pitchOf(f.startAim), pitchOf(f.look), eye);
  camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z + Math.cos(yaw) * Math.cos(pitch));
}

function step(f: Flight, delta: number): boolean {
  f.time += Math.min(delta, MAX_FRAME);
  const { value, speed } = glide(f.leg, f.time);
  const done = f.time >= f.leg.duration;
  f.progress = MathUtils.clamp(value, 0, 1);
  f.speed = done ? 0 : speed;
  return done;
}

function light(mesh: Mesh | null, progress: number): void {
  if (mesh) (mesh.material as MeshBasicMaterial).opacity = MathUtils.smoothstep(progress, 0.1, 0.6);
}

/**
 * Takes the follow camera's place while a computer is used: walks the view up to the glass, sits down and leans in until
 * the picture fills the window, and goes back the same way. Its sharp picture fades in over the room's small one.
 */
export function ComputerCamera({ computer, runtime, world, targetRef, reducedMotion }: ComputerCameraProps) {
  const camera = useThree((s) => s.camera);
  const element = useThree((s) => s.gl.domElement);
  const flight = useRef<Flight | null>(null);
  const meshRef = useRef<Mesh>(null);
  const { geometry, material } = useDisposables(() => {
    const texture = new CanvasTexture(computerPicture(computer));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const picture = new MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, toneMapped: false });
    picture.addEventListener("dispose", () => texture.dispose());
    return { geometry: new PlaneGeometry(computer.width, computer.height), material: picture };
  });

  useLayoutEffect(() => {
    const { center, normal, up } = computer;
    const mesh = meshRef.current!;
    mesh.up.set(...up);
    mesh.position.set(...center).addScaledVector(new Vector3(...normal), 0.002);
    mesh.lookAt(center[0] + normal[0], center[1] + normal[1], center[2] + normal[2]);
  }, [computer]);

  useFrame((_, delta) => {
    const node = targetRef.current;
    if (!node || !(camera instanceof PerspectiveCamera)) return;
    const { phase, arrive } = useComputerStore.getState();
    if (phase === "idle") return; // the follow camera takes over from exactly here
    const f = (flight.current ??= new Flight());
    if (!f.started) {
      f.started = true;
      f.start.copy(camera.position);
      camera.getWorldDirection(f.startAim);
      // A new canvas has a new camera: it was not anywhere yet.
      if (recordCameraCanvas(runtime, element) || phase !== "entering") trackStart(f, runtime, world, node, 1);
      if (phase !== "entering") f.progress = 1;
    }
    trackStart(f, runtime, world, node, dampFactor(6, Math.min(delta, MAX_FRAME)));
    trackScreen(f, computer, camera, element);
    if (phase !== f.phase && phase !== "using") startLeg(f, phase, reducedMotion);
    f.phase = phase;
    const done = phase === "using" || step(f, delta);
    place(f, camera, computer);
    light(meshRef.current, f.progress);
    if (done && phase !== "using") arrive();
  });

  return <mesh ref={meshRef} name="computer-picture" geometry={geometry} material={material} />;
}
