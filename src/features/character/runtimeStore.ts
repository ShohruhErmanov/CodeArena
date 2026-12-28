import { SPAWN, type CharacterRuntime } from "./runtime";
import { createCharacterState } from "./controllers/characterController";
import { ZOOM } from "./camera/zoom";
import type { CollisionWorld } from "./physics/collision";
import { setPlayerSource, setViewSource } from "./playerSpot";

let runtime: CharacterRuntime | null = null;

/**
 * The one player runtime, kept at module level so it survives Canvas remounts
 * (quality changes recreate the WebGL context; the player should not respawn).
 */
export function getCharacterRuntime(world: CollisionWorld): CharacterRuntime {
  if (!runtime) {
    runtime = {
      character: createCharacterState(SPAWN.x, SPAWN.z, SPAWN.yaw, world),
      cameraYaw: 0,
      cameraPitch: 0.32,
      cameraDistance: ZOOM.start,
      cameraCanvas: null,
      clip: "Idle",
    };
    setPlayerSource(runtime.character);
    setViewSource(runtime);
  }
  return runtime;
}

/** Instantly moves the player (fast travel). Clears velocity and air state. */
export function teleportCharacter(world: CollisionWorld, x: number, z: number, yaw: number): void {
  const r = getCharacterRuntime(world);
  const fresh = createCharacterState(x, z, yaw, world);
  Object.assign(r.character, fresh);
  r.cameraYaw = yaw + Math.PI; // camera behind the new heading
}
