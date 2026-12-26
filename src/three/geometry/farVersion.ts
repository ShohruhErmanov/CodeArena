import { BufferAttribute, BufferGeometry } from "three";
import { workerClient } from "@/lib/workerClient";
import { floatsOf } from "./attributes";
import { simplifyPart, type FarOptions, type PlainPart, type Simplifier } from "./simplifyPart";

export { LOD_ERROR, loadSimplifier, type FarOptions, type Simplifier } from "./simplifyPart";

/** Every attribute as plain floats of its own. */
function plain(geometry: BufferGeometry): PlainPart {
  const attributes: PlainPart["attributes"] = {};
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    attributes[name] = { values: floatsOf(attribute, size), size };
  }
  return { index: Uint32Array.from(geometry.index!.array), attributes };
}

function geometryOf(part: PlainPart, normalized: (name: string) => boolean = () => false): BufferGeometry {
  const geometry = new BufferGeometry();
  for (const [name, { values, size }] of Object.entries(part.attributes)) geometry.setAttribute(name, new BufferAttribute(values, size, normalized(name)));
  geometry.setIndex(new BufferAttribute(part.index, 1));
  return geometry;
}

/**
 * The far version of one part: the same surface with fewer triangles, its vertices compacted. "same" when simplifying
 * would not save enough, "none" when the whole part is smaller than the error and may simply not be drawn.
 */
export function farVersion(geometry: BufferGeometry, simplifier: Simplifier, options?: FarOptions): BufferGeometry | "same" | "none" {
  if (!geometry.index) return "same";
  const far = simplifyPart(plain(geometry), simplifier, options);
  return typeof far === "string" ? far : geometryOf(far, (name) => geometry.getAttribute(name).normalized);
}

export interface SimplifyRequest {
  part: PlainPart;
  options?: FarOptions;
}

const client = workerClient<SimplifyRequest, PlainPart | "same" | "none">(() => new Worker(new URL("./simplify.worker.ts", import.meta.url), { type: "module" }));

/** The same in a worker: a whole car takes about 160 ms, during which the page would stand still. */
export async function farVersionInWorker(geometry: BufferGeometry, options?: FarOptions): Promise<BufferGeometry | "same" | "none"> {
  if (!geometry.index) return "same";
  const part = plain(geometry);
  const far = await client.run({ part, options }, [part.index.buffer, ...Object.values(part.attributes).map((a) => a.values.buffer)] as Transferable[]);
  return typeof far === "string" ? far : geometryOf(far);
}

/** Near or far, with a little slack so that a piece on the line does not flicker as the camera sways. */
export function isFar(wasFar: boolean, distanceSq: number, reach: number): boolean {
  if (!Number.isFinite(reach)) return false;
  const edge = wasFar ? reach - 0.5 : reach;
  return distanceSq > edge * edge;
}
