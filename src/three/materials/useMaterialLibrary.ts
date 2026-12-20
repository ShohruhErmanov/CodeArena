import { use, useEffect } from "react";
import { loadSurfaces, MaterialLibrary, type SurfaceDetail } from "./materialLibrary";

const libraries = new Map<SurfaceDetail, Promise<MaterialLibrary>>();

function getLibrary(detail: SurfaceDetail): Promise<MaterialLibrary> {
  let promise = libraries.get(detail);
  if (!promise) {
    // loadSurfaces never rejects: a missing map degrades to a flat colour.
    promise = loadSurfaces(detail, import.meta.env.BASE_URL).then((surfaces) => new MaterialLibrary(surfaces));
    libraries.set(detail, promise);
  }
  return promise;
}

/** The shared world materials. Suspends until the surface maps are decoded. */
export function useMaterialLibrary(detail: SurfaceDetail): MaterialLibrary {
  return use(getLibrary(detail));
}

/** Releases the GPU copies when the world unmounts. Mount once, at the scene root. */
export function useMaterialLibraryCleanup(detail: SurfaceDetail): void {
  useEffect(
    () => () => {
      void libraries.get(detail)?.then((library) => library.dispose());
    },
    [detail],
  );
}
