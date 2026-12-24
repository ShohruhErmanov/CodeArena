import type { DirectionalLight } from "three";

/**
 * Holds a sun's shadow map still, or lets it follow again. While held the map is not drawn again, except once when
 * holding starts or the sun itself changes (`sun`, any key for its direction and area).
 *
 * - "follow": not held; place the light and let the map be drawn every frame.
 * - "refresh": held from now on; place the light this once, the map is drawn once.
 * - "held": leave the light where it is.
 */
export function holdShadow(light: DirectionalLight, hold: boolean, sun: string): "follow" | "refresh" | "held" {
  const { shadow } = light;
  const held = !shadow.autoUpdate;
  if (!hold) {
    if (held) shadow.autoUpdate = true;
    return "follow";
  }
  if (held && light.userData.heldSun === sun) return "held";
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;
  light.userData.heldSun = sun;
  return "refresh";
}
