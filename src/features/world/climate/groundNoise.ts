/**
 * The noise that the outdoor shader spreads puddles, drifts and ice with (climateMaterial.ts), in TypeScript: a wheel stands
 * in the puddle that is drawn under it. Keep both the same.
 */
const fract = (v: number): number => v - Math.floor(v);

export function outdoorHash(x: number, y: number): number {
  let [a, b] = [fract(x * 0.1031), fract(y * 0.1031)];
  // vec3( p.xyx ): the third part starts like the first.
  let c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}

export function outdoorNoise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  let [f, g] = [x - i, y - j];
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  const low = outdoorHash(i, j) * (1 - f) + outdoorHash(i + 1, j) * f;
  const high = outdoorHash(i, j + 1) * (1 - f) + outdoorHash(i + 1, j + 1) * f;
  return low * (1 - g) + high * g;
}

export function smoothstep(from: number, to: number, v: number): number {
  const u = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return u * u * (3 - 2 * u);
}
