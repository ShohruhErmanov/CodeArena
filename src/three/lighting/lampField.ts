import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGFormat } from "three";

/** Half-size of the square world the map covers, and its pixels a side: about 1.1 m each, finer than the edge of a pool of light. */
export const FIELD_HALF = 560;
const PIXELS = 1024;
/** Beyond this distance the light of a lamp is not worth a pixel, metres. */
const REACH = 15;

export interface FieldLamp {
  x: number;
  z: number;
  ground: number;
  height: number;
}

/**
 * Light of one lamp on level ground, 1 right below it: falls with the square of the distance and with the slant at which
 * it arrives, and ends softly at the reach.
 */
export function lampLight(away: number, height: number): number {
  const fall = (height * height) / (away * away + height * height);
  const end = Math.max(0, 1 - (away / REACH) ** 4);
  return fall ** 1.5 * end;
}

/**
 * What all street lamps give, seen from above: red is the light on the ground, green the height of that ground. Every
 * outdoor material reads it once (climateMaterial.ts), so hundreds of lamps light roads, walls and trees without a
 * single real light and without a draw call.
 */
export function createLampField(lamps: readonly FieldLamp[]): DataTexture {
  const light = new Float32Array(PIXELS * PIXELS);
  const ground = new Float32Array(PIXELS * PIXELS);
  const nearest = new Float32Array(PIXELS * PIXELS).fill(Infinity);
  const size = (2 * FIELD_HALF) / PIXELS;
  const reach = Math.ceil(REACH / size) + 1;
  for (const lamp of lamps) {
    const [ci, cj] = [(lamp.x + FIELD_HALF) / size - 0.5, (lamp.z + FIELD_HALF) / size - 0.5];
    for (let j = Math.max(0, Math.floor(cj) - reach); j <= Math.min(PIXELS - 1, Math.ceil(cj) + reach); j += 1) {
      for (let i = Math.max(0, Math.floor(ci) - reach); i <= Math.min(PIXELS - 1, Math.ceil(ci) + reach); i += 1) {
        const away = Math.hypot(i - ci, j - cj) * size;
        const at = j * PIXELS + i;
        light[at]! += lampLight(away, lamp.height);
        if (away >= nearest[at]!) continue;
        nearest[at] = away;
        ground[at] = lamp.ground;
      }
    }
  }
  const data = new Uint16Array(PIXELS * PIXELS * 2);
  for (let at = 0; at < light.length; at += 1) {
    data[at * 2] = DataUtils.toHalfFloat(Math.min(light[at]!, 1.6));
    data[at * 2 + 1] = DataUtils.toHalfFloat(ground[at]!);
  }
  const texture = new DataTexture(data, PIXELS, PIXELS, RGFormat, HalfFloatType);
  texture.name = "lamp-field";
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}
