import { createStore } from "zustand/vanilla";

/**
 * Player input. A vanilla Zustand store with no React subscribers on the hot
 * path: the simulation reads `getState()` inside useFrame, so key and joystick
 * events never trigger React renders.
 */
<<<<<<< HEAD
export type InputAction = "forward" | "back" | "left" | "right" | "sprint" | "jump" | "interact" | "camera" | "reset" | "zoomIn" | "zoomOut";
=======
export type InputAction = "forward" | "back" | "left" | "right" | "sprint" | "jump" | "interact" | "camera" | "reset" | "horn" | DriveCommand;
/** Switches of a car, one press each; they do nothing on foot. */
export type DriveCommand = "headlights" | "indicateLeft" | "indicateRight" | "hazard" | "cabinLight" | "sound";
const DRIVE_COMMANDS: ReadonlySet<string> = new Set<DriveCommand>(["headlights", "indicateLeft", "indicateRight", "hazard", "cabinLight", "sound"]);
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5

export const KEY_BINDINGS: Readonly<Record<string, InputAction>> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
  Space: "jump",
  KeyE: "interact",
  // C: the next camera view, on foot and in a car. In a car R puts the car back on its last clear spot (Space is the handbrake).
  KeyC: "camera",
  KeyR: "reset",
<<<<<<< HEAD
  // The keys with + and −, wherever Shift is.
  Equal: "zoomIn",
  NumpadAdd: "zoomIn",
  Minus: "zoomOut",
  NumpadSubtract: "zoomOut",
=======
  KeyL: "headlights",
  KeyZ: "indicateLeft",
  KeyX: "indicateRight",
  KeyV: "hazard",
  KeyI: "cabinLight",
  KeyM: "sound",
  KeyH: "horn",
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
};

export interface InputState {
  /** Physical keys currently held (KeyboardEvent.code). */
  keys: ReadonlySet<string>;
  /** Virtual joystick, each axis -1…1 (y: forward positive). */
  joystick: { x: number; y: number };
  /** Touch sprint toggle. */
  sprintToggle: boolean;
  /** Edge-triggered presses waiting to be consumed by the simulation. */
  pendingJump: boolean;
  pendingInteract: boolean;
  pendingCamera: boolean;
  pendingReset: boolean;
<<<<<<< HEAD
  /** Presses of the zoom keys, positive: away from the player. Only the walking camera reads them. */
  pendingZoom: number;
=======
  /** Switches pressed since the last read, in order. */
  pendingDrive: readonly DriveCommand[];
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  /** False while a dialog is open: all movement input is ignored. */
  enabled: boolean;
}

const NO_COMMANDS: readonly DriveCommand[] = Object.freeze([]);

const initialState: InputState = {
  keys: new Set(),
  joystick: { x: 0, y: 0 },
  sprintToggle: false,
  pendingJump: false,
  pendingInteract: false,
  pendingCamera: false,
  pendingReset: false,
<<<<<<< HEAD
  pendingZoom: 0,
=======
  pendingDrive: NO_COMMANDS,
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  enabled: true,
};

export const inputStore = createStore<InputState>()(() => ({ ...initialState, keys: new Set() }));

const zoomDirection = (action: InputAction): number => (action === "zoomOut" ? 1 : action === "zoomIn" ? -1 : 0);

export function pressKey(code: string): void {
  const action = KEY_BINDINGS[code];
  if (!action) return;
  const state = inputStore.getState();
  if (state.keys.has(code)) return; // key repeat: not a new press
  const keys = new Set(state.keys);
  keys.add(code);
  inputStore.setState({
    keys,
    pendingJump: state.pendingJump || (action === "jump" && state.enabled),
    pendingInteract: state.pendingInteract || (action === "interact" && state.enabled),
    pendingCamera: state.pendingCamera || (action === "camera" && state.enabled),
    pendingReset: state.pendingReset || (action === "reset" && state.enabled),
<<<<<<< HEAD
    pendingZoom: state.enabled ? state.pendingZoom + zoomDirection(action) : 0,
=======
    pendingDrive: DRIVE_COMMANDS.has(action) && state.enabled ? [...state.pendingDrive, action as DriveCommand] : state.pendingDrive,
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  });
}

export function releaseKey(code: string): void {
  const state = inputStore.getState();
  if (!state.keys.has(code)) return;
  const keys = new Set(state.keys);
  keys.delete(code);
  inputStore.setState({ keys });
}

const NOTHING_PENDING = { pendingJump: false, pendingInteract: false, pendingCamera: false, pendingReset: false, pendingDrive: NO_COMMANDS } as const;

const anyPending = (s: InputState) => s.pendingJump || s.pendingInteract || s.pendingCamera || s.pendingReset || s.pendingDrive.length > 0;

/** Drops every held key and stick deflection (window blur, tab hidden, dialog opened). */
export function releaseAll(): void {
<<<<<<< HEAD
  inputStore.setState({ keys: new Set(), joystick: { x: 0, y: 0 }, pendingJump: false, pendingInteract: false, pendingCamera: false, pendingReset: false, pendingZoom: 0 });
=======
  inputStore.setState({ keys: new Set(), joystick: { x: 0, y: 0 }, ...NOTHING_PENDING });
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
}

export function setJoystick(x: number, y: number): void {
  const length = Math.hypot(x, y);
  const scale = length > 1 ? 1 / length : 1;
  inputStore.setState({ joystick: { x: x * scale, y: y * scale } });
}

export function setSprintToggle(on: boolean): void {
  inputStore.setState({ sprintToggle: on });
}

export function requestJump(): void {
  if (inputStore.getState().enabled) inputStore.setState({ pendingJump: true });
}

export function requestInteract(): void {
  if (inputStore.getState().enabled) inputStore.setState({ pendingInteract: true });
}

export function setInputEnabled(enabled: boolean): void {
  if (!enabled) releaseAll();
  inputStore.setState({ enabled });
}

export interface MovementSnapshot {
  x: number;
  y: number;
  sprint: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
}

function isHeld(keys: ReadonlySet<string>, action: InputAction): boolean {
  for (const code of keys) if (KEY_BINDINGS[code] === action) return true;
  return false;
}

/**
 * Reads movement for one simulation step and consumes the edge-triggered
 * presses, except those of the camera (consumeCamera). Keyboard and joystick combine; the result is clamped to the unit circle.
 */
export function consumeMovement(): MovementSnapshot {
  const state = inputStore.getState();
  if (!state.enabled) return { x: 0, y: 0, sprint: false, jumpPressed: false, interactPressed: false };
  const { keys, joystick } = state;
  let x = (isHeld(keys, "right") ? 1 : 0) - (isHeld(keys, "left") ? 1 : 0) + joystick.x;
  let y = (isHeld(keys, "forward") ? 1 : 0) - (isHeld(keys, "back") ? 1 : 0) + joystick.y;
  const length = Math.hypot(x, y);
  if (length > 1) {
    x /= length;
    y /= length;
  }
  const snapshot: MovementSnapshot = {
    x,
    y,
    sprint: isHeld(keys, "sprint") || state.sprintToggle,
    jumpPressed: state.pendingJump,
    interactPressed: state.pendingInteract,
  };
<<<<<<< HEAD
  if (state.pendingJump || state.pendingInteract || state.pendingReset) {
    inputStore.setState({ pendingJump: false, pendingInteract: false, pendingReset: false });
=======
  if (anyPending(state)) {
    inputStore.setState({ ...NOTHING_PENDING });
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  }
  return snapshot;
}

export interface CameraSnapshot {
  /** Presses of the zoom keys since the last frame, positive: away from the player. */
  zoomPresses: number;
  /** -1, 0 or 1: a zoom key that is held. */
  zoomHeld: number;
  nextView: boolean;
}

/** Reads the walking camera's keys and consumes their presses. */
export function consumeCamera(): CameraSnapshot {
  const { enabled, keys, pendingZoom, pendingCamera } = inputStore.getState();
  if (pendingZoom !== 0 || pendingCamera) inputStore.setState({ pendingZoom: 0, pendingCamera: false });
  if (!enabled) return { zoomPresses: 0, zoomHeld: 0, nextView: false };
  return { zoomPresses: pendingZoom, zoomHeld: (isHeld(keys, "zoomOut") ? 1 : 0) - (isHeld(keys, "zoomIn") ? 1 : 0), nextView: pendingCamera };
}

export interface DrivingSnapshot {
  /** -1…1: W/↑ or the stick forward accelerates, S/↓ or the stick back brakes and reverses. */
  throttle: number;
  /** -1…1: positive steers left (A/←). */
  steer: number;
  handbrake: boolean;
  interactPressed: boolean;
  cameraPressed: boolean;
  resetPressed: boolean;
  /** Held, like a real one. */
  horn: boolean;
  commands: readonly DriveCommand[];
}

/**
 * Reads the same keys and stick for driving and consumes every edge-triggered press (so a jump queued while
 * driving does not fire after getting out). Space is held for the handbrake.
 */
export function consumeDriving(): DrivingSnapshot {
  const state = inputStore.getState();
  if (!state.enabled) return { throttle: 0, steer: 0, handbrake: false, interactPressed: false, cameraPressed: false, resetPressed: false, horn: false, commands: NO_COMMANDS };
  const { keys, joystick } = state;
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const snapshot: DrivingSnapshot = {
    throttle: clamp((isHeld(keys, "forward") ? 1 : 0) - (isHeld(keys, "back") ? 1 : 0) + joystick.y),
    steer: clamp((isHeld(keys, "left") ? 1 : 0) - (isHeld(keys, "right") ? 1 : 0) - joystick.x),
    handbrake: isHeld(keys, "jump"),
    interactPressed: state.pendingInteract,
    cameraPressed: state.pendingCamera,
    resetPressed: state.pendingReset,
    horn: isHeld(keys, "horn"),
    commands: state.pendingDrive,
  };
  if (anyPending(state)) {
    inputStore.setState({ ...NOTHING_PENDING });
  }
  return snapshot;
}

/** On-screen pedal and button presses use the keyboard's own codes, so touch and keys never double up. */
export function holdVirtualKey(code: string, down: boolean): void {
  if (down) pressKey(code);
  else releaseKey(code);
}

/** True when keyboard input belongs to a text field, not the game. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== "string") return false;
  const element = target as HTMLElement;
  const tag = element.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || element.isContentEditable === true;
}

/** Test helper. */
export function resetInput(): void {
  inputStore.setState({ ...initialState, keys: new Set(), joystick: { x: 0, y: 0 } });
}
