import { Grid } from "@react-three/drei";
import { palette } from "@/three/materials/palette";

/**
 * Ground plane plus a fading navigation grid (2 m cells, 20 m sections). The grid
 * is a single shader quad, so it costs one draw call at any size.
 */
export function Ground() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[700, 700]} />
        <meshStandardMaterial color={palette.ground} roughness={0.92} metalness={0.05} />
      </mesh>
      <Grid
        position={[0, 0.02, 0]}
        args={[10, 10]}
        infiniteGrid
        cellSize={2}
        cellThickness={0.6}
        cellColor="#16203a"
        sectionSize={20}
        sectionThickness={1}
        sectionColor="#24407a"
        fadeDistance={260}
        fadeStrength={1.6}
        followCamera={false}
      />
    </group>
  );
}
