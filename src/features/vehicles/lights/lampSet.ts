import { AdditiveBlending, BufferGeometry, Color, DataTexture, Float32BufferAttribute, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, type Group, type Material, type Object3D, type Texture, Vector3 } from "three";
import type { Vec3, VehicleSpec } from "../config/vehicles";
import type { LampLevels } from "../state/lights";

type Glow = keyof LampLevels;

/** Colour and size (metres) of the halo each group of lamps gets, and its strength by day and by night. */
const GLOWS: Record<Glow, { color: string; size: number; day: number; night: number }> = {
  head: { color: "#eaf2ff", size: 0.85, day: 0.55, night: 1 },
  tail: { color: "#ff2014", size: 0.4, day: 0.2, night: 0.5 },
  brake: { color: "#ff2a1c", size: 0.7, day: 0.75, night: 1 },
  reverse: { color: "#f6f8ff", size: 0.4, day: 0.55, night: 0.8 },
  left: { color: "#ff9416", size: 0.5, day: 0.85, night: 1 },
  right: { color: "#ff9416", size: 0.5, day: 0.85, night: 1 },
  cabin: { color: "#ffe2b8", size: 0.5, day: 0.15, night: 0.55 },
};

/** The lens materials the Blender step keeps apart (scripts/blender/condense_vehicle.py), and what lights them. */
const LENSES: Record<string, (l: LampLevels) => number> = {
  lamp_head: (l) => l.head * 2.2,
  lamp_tail: (l) => l.tail * 0.7 + l.brake * 2,
  lamp_reverse: (l) => l.reverse * 1.6,
  lamp_turn_l: (l) => l.left * 2.2,
  lamp_turn_r: (l) => l.right * 2.2,
};
const LENS_COLORS: Record<string, string> = { lamp_head: "#eef4ff", lamp_tail: "#ff1a10", lamp_reverse: "#f4f7ff", lamp_turn_l: "#ff8a10", lamp_turn_r: "#ff8a10" };

/**
 * The cabin lamp: the surfaces that face it glow a little, fading with the distance. The outside of the car faces away
 * from it and stays dark, and no light source is added, which every material of the city would have to be drawn with.
 */
const CABIN_PARS = /* glsl */ `
uniform float uCabin;
uniform vec3 uCabinLamp;
`;
const CABIN_GLOW = /* glsl */ `
#include <emissivemap_fragment>
{
  vec3 toLamp = ( viewMatrix * vec4( uCabinLamp, 1.0 ) ).xyz + vViewPosition;
  float reach = max( length( toLamp ), 0.05 );
  float facing = max( dot( normal, toLamp / reach ), 0.0 );
  totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.84, 0.62 ) * uCabin * ( 0.15 + facing ) * step( 0.001, facing ) / ( 1.0 + 3.0 * reach * reach );
}
`;
/** Brightness of the cabin lamp by night; by day it hardly shows. */
const CABIN_POWER = { day: 0.3, night: 1.6 };

/** Beam on the ground: starts just ahead of the bumper, metres. */
const BEAM = { length: 18, width: 8, ahead: 0.4, height: 0.045 };

function picture(width: number, height: number, alpha: (u: number, v: number) => number): Texture {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const a = Math.max(0, Math.min(1, alpha((x + 0.5) / width, (y + 0.5) / height)));
      data.set([a * 255, a * 255, a * 255, 255], (y * width + x) * 4);
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

let shared: { halo: Texture; beam: Texture } | null = null;
/** Two small pictures, drawn once for all cars and kept for the life of the page. */
function pictures() {
  shared ??= {
    halo: picture(64, 64, (u, v) => {
      const r = Math.hypot(u - 0.5, v - 0.5) * 2;
      return Math.max(0, 1 - r) ** 2.2 + 0.7 * Math.max(0, 1 - r * 3.4);
    }),
    // Two cones side by side that spread and fade with the distance (v = 0 at the car).
    beam: picture(64, 96, (u, v) => {
      const spread = 0.1 + 0.17 * v;
      const cone = (centre: number) => Math.exp(-(((u - centre) / spread) ** 2));
      return Math.min(1, cone(0.4) + cone(0.6)) * Math.min(1, v * 9) * (1 - v) ** 1.25 * Math.min(1, Math.min(u, 1 - u) * 8);
    }),
  };
  return shared;
}

function halo(kind: Glow, points: readonly Vec3[]): Points<BufferGeometry, PointsMaterial> {
  const { color, size } = GLOWS[kind];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap((p) => [...p]), 3));
  const glow = new Points(geometry, new PointsMaterial({ map: pictures().halo, color, size, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  glow.name = `glow-${kind}`;
  glow.visible = false;
  return glow;
}

/**
 * The lamps of one car. Unlit lamps cost nothing: a halo is drawn (one call per group) only while its lamps shine, and
 * the lenses are the model's own meshes with their emission turned up. The headlights' beam is a picture on the road, not
 * a light source: a real one would make every surface of the city dearer to draw. Cars whose authors did not model
 * separate lenses (Gentra, Malibu) have the halos and the beam only.
 */
export class LampSet {
  private readonly lenses: Array<{ material: MeshStandardMaterial; level: (l: LampLevels) => number }> = [];
  private readonly owned: Material[] = [];
  private readonly halos: Partial<Record<Glow, Points<BufferGeometry, PointsMaterial>>> = {};
  private readonly cabin = { uCabin: { value: 0 }, uCabinLamp: { value: new Vector3() } };
  private readonly cabinAt = new Vector3();
  private readonly beam: Mesh<PlaneGeometry, MeshBasicMaterial>;

  constructor(root: Object3D, private readonly sprung: Group, spec: Pick<VehicleSpec, "lamps" | "length">) {
    const clones = new Map<Material, MeshStandardMaterial>();
    root.traverse((o) => {
      if (!(o instanceof Mesh) || Array.isArray(o.material)) return;
      const source: unknown = o.material;
      if (!(source instanceof MeshStandardMaterial)) return;
      const level = LENSES[source.name];
      if (!level && source.transparent) return;
      // The file is shared by every canvas that shows this car: its materials are never changed, only copies.
      let copy = clones.get(source);
      if (!copy) {
        copy = source.clone();
        if (level) {
          copy.emissive = new Color(LENS_COLORS[source.name]);
          copy.emissiveIntensity = 0;
          this.lenses.push({ material: copy, level });
        } else {
          this.lightCabin(copy);
        }
        clones.set(source, copy);
        this.owned.push(copy);
      }
      o.material = copy;
    });
    const lamp = spec.lamps.cabin[0];
    if (lamp) this.cabinAt.set(lamp[0], lamp[1], lamp[2]);
    for (const kind of Object.keys(GLOWS) as Glow[]) {
      const glow = halo(kind, spec.lamps[kind]);
      this.halos[kind] = glow;
      sprung.add(glow);
    }
    const plane = new PlaneGeometry(BEAM.width, BEAM.length).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.beam = new Mesh(plane, new MeshBasicMaterial({ map: pictures().beam, color: "#dfe9ff", blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.beam.position.set(0, BEAM.height, spec.length / 2 + BEAM.ahead + BEAM.length / 2);
    this.beam.name = "headlight-beam";
    this.beam.visible = false;
    // It lies on the road, so it stays level while the body dives and squats on its springs.
    root.add(this.beam);
  }

  private lightCabin(material: MeshStandardMaterial): void {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.cabin);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>${CABIN_PARS}`).replace("#include <emissivemap_fragment>", CABIN_GLOW);
    };
    material.customProgramCacheKey = () => "vehicle-cabin";
  }

  /**
   * Brightness from the car's lamps; `night` (0…1) makes halos and beam stand out in the dark and fade by day. From the
   * driver's seat the headlights' halos are left out: the bonnet hides them, except through gaps some models have.
   */
  show(levels: LampLevels, night: number, fromInside = false): void {
    this.cabin.uCabin.value = levels.cabin * (CABIN_POWER.day + (CABIN_POWER.night - CABIN_POWER.day) * night);
    if (levels.cabin > 0) this.sprung.localToWorld(this.cabin.uCabinLamp.value.copy(this.cabinAt));
    for (const { material, level } of this.lenses) material.emissiveIntensity = level(levels);
    for (const kind of Object.keys(GLOWS) as Glow[]) {
      const glow = this.halos[kind]!;
      const level = levels[kind];
      glow.visible = level > 0.01 && !(fromInside && kind === "head");
      if (glow.visible) glow.material.opacity = level * (GLOWS[kind].day + (GLOWS[kind].night - GLOWS[kind].day) * night);
    }
    this.beam.visible = levels.head > 0.01;
    if (this.beam.visible) this.beam.material.opacity = levels.head * (0.05 + 0.9 * night);
  }

  dispose(): void {
    for (const part of [...Object.values(this.halos), this.beam]) {
      part.removeFromParent();
      part.geometry.dispose();
      part.material.dispose();
    }
    for (const material of this.owned) material.dispose();
  }
}
