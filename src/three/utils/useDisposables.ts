import { useEffect, useState } from "react";

interface Disposable {
  dispose: () => void;
}

/**
 * Creates GPU resources (materials, geometries) once per component and disposes
 * them on unmount. Fiber only disposes resources it creates from JSX; anything
 * passed through props (`material={...}`) or `args` stays ours to release.
 */
export function useDisposables<T extends Record<string, Disposable>>(factory: () => T): T {
  // Lazy state initialiser: the factory runs once per mount.
  const [resources] = useState(factory);
  useEffect(
    () => () => {
      for (const resource of Object.values(resources)) resource.dispose();
    },
    [resources],
  );
  return resources;
}
