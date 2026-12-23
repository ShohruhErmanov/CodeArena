import { MeshBasicMaterial, MeshStandardMaterial } from "three";
import { applyClimate } from "@/three/materials/climateMaterial";
import { useDisposables } from "@/three/utils/useDisposables";
import type { BackendMaterials } from "./backendBatches";

/** The district's own three materials: the windows and lights take their colour per piece (backendBatches.ts). */
export function useBackendMaterials(): BackendMaterials {
  return useDisposables(() => ({
    BK_Body: applyClimate(new MeshStandardMaterial({ name: "BK_Body", vertexColors: true, roughness: 0.72, metalness: 0.05 }), { surface: "greens" }),
    BK_Glass: new MeshStandardMaterial({ name: "BK_Glass", vertexColors: true, roughness: 0.16, metalness: 0.55, emissive: "#0a1622" }),
    BK_Glow: new MeshBasicMaterial({ name: "BK_Glow", vertexColors: true, toneMapped: false }),
  }));
}
