import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { useNavigationStore } from "./store";

/** Walking or driving through the 3D city. Inside a building the coordinates are the room's own: nothing to find on a map. */
export function useOutdoors(): boolean {
  const in3D = useWorldStore((s) => s.viewMode === "3d" && s.sceneReady && !isRendererUnavailable(s.rendererStatus));
  const exploring = useCameraStore((s) => s.mode === "explore");
  const outdoors = useInteriorStore((s) => s.insideId === null);
  const inCompany = useCompanyStore((s) => s.floorId !== null);
  return in3D && exploring && outdoors && !inCompany;
}

export function useMiniMapShown(): boolean {
  const wanted = useNavigationStore((s) => s.miniMap);
  return useOutdoors() && wanted;
}
