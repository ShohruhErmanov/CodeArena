import { BufferAttribute, RingGeometry } from "three";

export const CONTACT_SHADOW_RADIUS = 0.46;
const FADE_HEIGHT = 1.8;

/** Strength and size of the ground shadow for feet this far above the surface. */
export function contactShadowAt(height: number): { strength: number; scale: number } {
  const t = Math.min(1, Math.max(0, height / FADE_HEIGHT));
  return { strength: (1 - t) * (1 - t), scale: 1 + t * 0.7 };
}

/** Flat disc whose vertex alpha falls off smoothly to the rim, so it needs no texture. */
export function createContactShadowGeometry(): RingGeometry {
  const geometry = new RingGeometry(0, CONTACT_SHADOW_RADIUS, 28, 6);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const color = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    const t = 1 - Math.min(1, Math.hypot(position.getX(i), position.getZ(i)) / CONTACT_SHADOW_RADIUS);
    color[i * 4 + 3] = t * t * (3 - 2 * t);
  }
  geometry.setAttribute("color", new BufferAttribute(color, 4));
  return geometry;
}
