import { DoubleSide, MeshStandardMaterial } from "three";
import { applyClimate, type ClimateOptions } from "@/three/materials/climateMaterial";
import type { LibraryMaterialName, MaterialLibrary } from "@/three/materials/materialLibrary";
import { addMeadowVariation } from "../components/grassMaterial";
import type { RoadLayer } from "./roadGeometry";

type Shader = Parameters<MeshStandardMaterial["onBeforeCompile"]>[0];

/** Adds a step to a material's shader after the ones it already has. */
function extend(material: MeshStandardMaterial, name: string, change: (shader: Shader) => void): MeshStandardMaterial {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    change(shader);
  };
  material.customProgramCacheKey = () => `${key}|${name}`;
  return material;
}

/** Cuts a surface where another begins (MeshBuilder's `room`): clean edges at junctions without computing intersections. */
function cutByRoom(material: MeshStandardMaterial): MeshStandardMaterial {
  return extend(material, "room", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float room;\nvarying float vRoom;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoom = room;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vRoom;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif ( vRoom < 0.0 ) discard;");
  });
}

const LAYERS: Record<RoadLayer, { material: LibraryMaterialName; climate: ClimateOptions; color?: string; twoSided?: boolean; offset?: number }> = {
  asphalt: { material: "CA_Asphalt", climate: { surface: "road" }, offset: -1 },
  marking: { material: "CA_Marking", climate: { surface: "road" }, offset: -3 },
  paving: { material: "CA_Paving", climate: {}, offset: -1 },
  path: { material: "CA_Paving", climate: {}, color: "#c9b79b", offset: -1 },
  kerb: { material: "CA_Concrete", climate: {}, twoSided: true },
  wood: { material: "CA_Wood", climate: {} },
  concrete: { material: "CA_Stone", climate: {}, twoSided: true },
  metal: { material: "CA_Paint", climate: {}, color: "#dfe5ec" },
};

export function roadMaterial(layer: RoadLayer, library: MaterialLibrary): MeshStandardMaterial {
  const spec = LAYERS[layer];
  const material = library.get(spec.material).clone();
  if (spec.color) material.color.set(spec.color);
  if (spec.twoSided) material.side = DoubleSide;
  if (spec.offset) {
    // Thin layers on the ground: keeps them apart from it at a distance.
    material.polygonOffset = true;
    material.polygonOffsetFactor = spec.offset;
    material.polygonOffsetUnits = spec.offset;
  }
  return cutByRoom(applyClimate(material, spec.climate));
}

/** The city's meadow, with rock on steep slopes and sand along the water. */
export function terrainMaterial(library: MaterialLibrary): MeshStandardMaterial {
  return extend(addMeadowVariation(library.get("CA_Grass").clone()), "terrain", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 ground;\nvarying vec2 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = ground;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGround;").replace(
      "#include <roughnessmap_fragment>",
      `{
        float grain = outdoorNoise( vOutdoors.xz * 0.35 ) * 0.6 + outdoorNoise( vec2( vOutdoors.x + vOutdoors.z, vOutdoors.y * 2.2 ) * 0.5 ) * 0.4;
        vec3 rock = mix( vec3( 0.17, 0.165, 0.16 ), vec3( 0.36, 0.345, 0.32 ), grain );
        vec3 sand = mix( vec3( 0.40, 0.335, 0.235 ), vec3( 0.56, 0.48, 0.35 ), grain );
        diffuseColor.rgb = mix( diffuseColor.rgb, sand, smoothstep( 0.15, 0.75, vGround.y + ( grain - 0.5 ) * 0.4 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, rock, smoothstep( 0.2, 0.7, vGround.x + ( grain - 0.5 ) * 0.5 ) );
      }
      #include <roughnessmap_fragment>`,
    );
  });
}

/** River and lakes: clear at the shore, dark where it is deep, with ripples that move; ice and snow come from the climate. */
export function waterMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: "open-water", color: "#12657f", roughness: 0.06, metalness: 0, transparent: true });
  // What lies in the water is shaded at the bottom of it, not by an edge of the surface (postprocessing/ScenePost.ts).
  material.depthWrite = false;
  return extend(applyClimate(material, { surface: "water" }), "water", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float room;\nvarying float vDepth;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDepth = room;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vDepth;\nuniform float uWindTime;")
      .replace(
        "#include <roughnessmap_fragment>",
        `if ( vDepth < 0.0 ) discard;
        diffuseColor.rgb = mix( diffuseColor.rgb * 1.7 + vec3( 0.0, 0.07, 0.055 ), diffuseColor.rgb * 0.5, smoothstep( 0.0, 3.0, vDepth ) );
        diffuseColor.a = mix( 0.35, 0.93, smoothstep( 0.0, 1.6, vDepth ) );
        #include <roughnessmap_fragment>`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec2 p = vOutdoors.xz;
          float t = uWindTime;
          vec2 slope = vec2( 0.0 );
          slope += vec2( 0.8, 0.6 ) * cos( dot( p, vec2( 0.8, 0.6 ) ) * 0.9 + t * 1.1 );
          slope += vec2( -0.5, 0.87 ) * cos( dot( p, vec2( -0.5, 0.87 ) ) * 1.7 + t * 1.6 );
          slope += vec2( 0.3, -0.95 ) * cos( dot( p, vec2( 0.3, -0.95 ) ) * 3.1 + t * 2.3 );
          slope += ( vec2( outdoorNoise( p * 1.3 + t * 0.35 ), outdoorNoise( p * 1.3 + 31.7 - t * 0.3 ) ) - 0.5 ) * 3.0;
          float calm = ( 1.0 - smoothstep( 30.0, 220.0, length( vViewPosition ) ) * 0.8 );
          // Small ripples near the eye break up the mirror into glints.
          vec3 fine = outdoorRelief( p * 3.4 + vec2( t * 0.7, -t * 0.5 ) );
          slope += fine.yz * 1.6 * ( 1.0 - smoothstep( 12.0, 60.0, length( vViewPosition ) ) );
          normal = normalize( normal + ( viewMatrix * vec4( slope.x, 0.0, slope.y, 0.0 ) ).xyz * 0.032 * calm );
        }`,
      );
  });
}
