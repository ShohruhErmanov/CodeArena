import { CanvasTexture, Color, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material, type Object3D, type Texture } from "three";
import { CITY_CAR_ASSETS, type CityCarCode } from "@/three/loaders/assetRegistry";
import { PAINTS, type Paint } from "./paints";

/** The body colour of the cars made by scripts/assets/build-owned-cars.mjs. */
const PAINT_MATERIAL = "CA_Car_paint";
/** The cars of the city keep all their plain colours in one small picture of squares; this is the square of the body, in pixels. */
const PALETTE_MATERIAL = "body_palette";
const SQUARE = 8;
const BODY_SQUARES: Record<CityCarCode, readonly [x: number, y: number]> = {
  "chevrolet-damas": [12, 19],
  "chevrolet-cobalt": [12, 19],
  "chevrolet-onix": [12, 19],
  "chevrolet-tracker": [20, 27],
  "chevrolet-equinox": [27, 19],
  "chevrolet-traverse": [27, 27],
  "chevrolet-tahoe": [19, 27],
};
const SQUARE_OF = new Map(Object.entries(BODY_SQUARES).map(([code, square]) => [CITY_CAR_ASSETS[code as CityCarCode] as string, square]));

/** The palette with the body's square in another colour. */
function repainted(palette: Texture, [x, y]: readonly [number, number], hex: string): Texture {
  const image = palette.image as ImageBitmap;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [image.width, image.height];
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = hex;
  ctx.fillRect(Math.floor(x / SQUARE) * SQUARE, Math.floor(y / SQUARE) * SQUARE, SQUARE, SQUARE);
  const next = new CanvasTexture(canvas);
  next.colorSpace = SRGBColorSpace;
  next.flipY = palette.flipY;
  [next.wrapS, next.wrapT, next.minFilter, next.magFilter, next.generateMipmaps, next.channel] = [palette.wrapS, palette.wrapT, palette.minFilter, palette.magFilter, palette.generateMipmaps, palette.channel];
  return next;
}

/**
 * Gives a car of its own another colour and returns the way back. The model's file is shared by all who draw it, so the
 * paint is copied, never changed. `assetId`: the registry id of the model.
 */
export function paintModel(model: Object3D, paint: string | null, assetId: string): () => void {
  const hex = paint && paint in PAINTS ? PAINTS[paint as Paint] : null;
  if (!hex) return () => undefined;
  const square = SQUARE_OF.get(assetId);
  const color = new Color(hex);
  const copies = new Map<Material, Material>();
  const textures: Texture[] = [];
  const before: [Mesh, Mesh["material"]][] = [];
  const paintedCopy = (material: MeshStandardMaterial): Material | null => {
    if (material.name === PAINT_MATERIAL) {
      const next = material.clone();
      next.color.copy(color);
      // The colour it was sold in is in its vertices.
      next.vertexColors = false;
      return next;
    }
    if (material.name !== PALETTE_MATERIAL || !square || !material.map) return null;
    const next = material.clone();
    next.map = repainted(material.map, square, hex);
    textures.push(next.map);
    return next;
  };
  const painted = (material: Material): Material => {
    if (!(material instanceof MeshStandardMaterial)) return material;
    const known = copies.get(material);
    if (known) return known;
    const copy = paintedCopy(material);
    if (copy) copies.set(material, copy);
    return copy ?? material;
  };
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { material } = o as Mesh;
    const next = Array.isArray(material) ? material.map(painted) : painted(material);
    before.push([o, material]);
    o.material = next;
  });
  return () => {
    for (const [mesh, material] of before) mesh.material = material;
    for (const copy of [...copies.values(), ...textures]) copy.dispose();
  };
}
