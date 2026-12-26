import { useGLTF } from "@react-three/drei";
import { useEffect } from "react";
import { disposeObject3D } from "../utils/dispose";

/** The single-URL result of useGLTF (the hook is also typed for arrays of URLs). */
export type GLTFResult = Exclude<ReturnType<typeof useGLTF>, unknown[]>;

/**
 * Draco is disabled on purpose: drei would fetch its decoder from gstatic.com.
 * CodeArena assets use meshopt (decoder bundled in three-stdlib) or no geometry
 * compression, so loading never depends on a third-party CDN.
 */
const USE_DRACO = false;
const USE_MESHOPT = true;

const refCounts = new Map<string, number>();
const pendingRelease = new Map<string, ReturnType<typeof setTimeout>>();

/** Delay before releasing an unused asset: survives StrictMode remounts and quick zone switches. */
export const RELEASE_DELAY_MS = 1500;

function retain(url: string): void {
  const timer = pendingRelease.get(url);
  if (timer) {
    clearTimeout(timer);
    pendingRelease.delete(url);
  }
  refCounts.set(url, (refCounts.get(url) ?? 0) + 1);
}

function release(url: string, gltf: GLTFResult): void {
  const next = (refCounts.get(url) ?? 1) - 1;
  refCounts.set(url, next);
  if (next > 0) return;
  pendingRelease.set(
    url,
    setTimeout(() => {
      pendingRelease.delete(url);
      if ((refCounts.get(url) ?? 0) > 0) return;
      refCounts.delete(url);
      disposeObject3D(gltf.scene);
      useGLTF.clear(url);
    }, RELEASE_DELAY_MS),
  );
}

/**
 * useGLTF with reference-counted GPU cleanup. Suspends while loading (wrap in
 * <Suspense>) and throws on failure (wrap in an error boundary). When the last
 * component using a URL unmounts, the geometries/materials/textures are
 * disposed and the cache entry is dropped.
 */
export function useManagedGLTF(url: string): GLTFResult {
  // A single URL yields a single result; the hook is typed for the array overload too.
  const gltf = useGLTF(url, USE_DRACO, USE_MESHOPT) as GLTFResult;
  useEffect(() => {
    retain(url);
    return () => release(url, gltf);
  }, [url, gltf]);
  return gltf;
}

useManagedGLTF.preload = (url: string): void => {
  useGLTF.preload(url, USE_DRACO, USE_MESHOPT);
};

/** A failed download stays in the cache: dropped here, the next use of the URL asks the server again. */
export function forgetFailedGLTF(url: string): void {
  if (!refCounts.has(url)) useGLTF.clear(url);
}

/** Test/diagnostic helper. */
export function getAssetRefCount(url: string): number {
  return refCounts.get(url) ?? 0;
}
