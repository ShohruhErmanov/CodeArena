import { createStore } from "zustand/vanilla";

/**
 * Player input. A vanilla Zustand store with no React subscribers on the hot
 * path: the simulation reads `getState()` inside useFrame, so key and joystick
 * events never trigger React renders.
 */
export type InputAction = "forward" | "back" | "left" | "right" | "sprint" | "jump" | "interact";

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
  /** False while a dialog is open: all movement input is ignored. */
  enabled: boolean;
}

const initialState: InputState = {
  keys: new Set(),
  joystick: { x: 0, y: 0 },
  sprintToggle: false,
  pendingJump: false,
  pendingInteract: false,
  enabled: true,
};

export const inputStore = createStore<InputState>()(() => ({ ...initialState, keys: new Set() }));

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
  });
}

export function releaseKey(code: string): void {
  const state = inputStore.getState();
  if (!state.keys.has(code)) return;
  const keys = new Set(state.keys);
  keys.delete(code);
  inputStore.setState({ keys });
}

/** Drops every held key and stick deflection (window blur, tab hidden, dialog opened). */
export function releaseAll(): void {
  inputStore.setState({ keys: new Set(), joystick: { x: 0, y: 0 }, pendingJump: false, pendingInteract: false });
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
 * presses. Keyboard and joystick combine; the result is clamped to the unit circle.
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
  if (state.pendingJump || state.pendingInteract) inputStore.setState({ pendingJump: false, pendingInteract: false });
  return snapshot;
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
