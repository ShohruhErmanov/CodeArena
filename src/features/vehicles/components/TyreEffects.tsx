import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Color, PerspectiveCamera, type Group } from "three";
import type { QualityProfile } from "@/features/world/config/quality";
import { climate } from "@/features/world/climate/climateState";
import { currentLighting } from "@/three/lighting/lightingConfig";
import { advanceEffects, setEffectCapacity } from "../effects/contacts";
import { MarkMesh, PuffMesh } from "../effects/effectMeshes";

const WHITE = new Color("#ffffff");

/** Tyre marks, and the smoke, spray, snow and dust that wheels throw up. Two draw calls at most, none while there is nothing. */
export function TyreEffects({ profile, still }: { profile: QualityProfile; still: boolean }) {
  const group = useRef<Group>(null);
  const meshes = useRef<{ marks: MarkMesh; puffs: PuffMesh } | null>(null);
  const tint = useRef(new Color());

  useLayoutEffect(() => {
    const made = { marks: new MarkMesh(), puffs: new PuffMesh() };
    meshes.current = made;
    group.current?.add(made.marks.mesh, made.puffs.points);
    return () => {
      meshes.current = null;
      made.marks.dispose();
      made.puffs.dispose();
    };
  }, []);

  useEffect(() => setEffectCapacity(profile.tyreMarks, still ? 0 : profile.tyrePuffs), [profile.tyreMarks, profile.tyrePuffs, still]);

  useFrame(({ camera, gl }, delta) => {
    const made = meshes.current;
    if (!made) return;
    advanceEffects(Math.min(delta, 0.1));
    const rig = currentLighting();
    const pixels = camera instanceof PerspectiveCamera ? gl.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360)) : 500;
    made.marks.update(climate.snowCover);
    made.puffs.update(pixels, tint.current.set(rig.fog.color).lerp(WHITE, 0.4 - 0.3 * rig.stars));
  });

  return <group ref={group} name="tyre-effects" />;
}
