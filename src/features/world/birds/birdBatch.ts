import { Euler, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from "three";
import type { Bird } from "./bird";

/** Birds are drawn larger than life: nobody sees them from nearer than some 40 m. */
const DRAWN_SCALE = 1.6;
/** The frame of the wing beat with both wings stretched out flat: the pose of a glide. */
const GLIDE_FRAME = 0;

/** Weights of the wing-beat frames for one bird: the beat fades into the glide pose as the effort drops. */
export function wingWeights(weights: number[], phase: number, effort: number): void {
  const frames = weights.length;
  const at = phase * frames;
  const frame = Math.floor(at) % frames;
  const blend = at - Math.floor(at);
  weights.fill(0);
  weights[frame] = effort * (1 - blend);
  // The last frame runs into the first, so the beat has no seam.
  const next = (frame + 1) % frames;
  weights[next] = (weights[next] ?? 0) + effort * blend;
  weights[GLIDE_FRAME] = (weights[GLIDE_FRAME] ?? 0) + 1 - effort;
}

/** Draws a whole flock, every bird with its own wing pose, in one draw call. Geometry and material stay the loader's. */
export class BirdBatch {
  readonly mesh: InstancedMesh;
  private readonly weights: number[];
  private readonly pose: Mesh;
  private readonly model: Matrix4;
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly angles = new Euler(0, 0, 0, "YXZ");
  private readonly scale = new Vector3().setScalar(DRAWN_SCALE);

  constructor(scene: Object3D, count: number) {
    scene.updateMatrixWorld(true);
    const source = scene.getObjectByProperty("isMesh", true);
    if (!(source instanceof Mesh) || !source.morphTargetInfluences?.length) throw new Error("The bird model has no wing beat");
    this.model = source.matrixWorld.clone();
    this.pose = new Mesh(source.geometry, source.material);
    this.weights = source.morphTargetInfluences.map(() => 0);
    this.pose.morphTargetInfluences = this.weights;
    this.mesh = new InstancedMesh(source.geometry, source.material, count);
    this.mesh.name = "city-birds";
    // They are all over the sky: bounds that follow them would cost more than they save.
    this.mesh.frustumCulled = false;
  }

  update(birds: readonly Bird[]): void {
    let index = 0;
    for (const bird of birds) {
      if (bird.hidden) continue;
      this.position.set(bird.x, bird.y, bird.z);
      // Nose up when climbing; the inner wing drops in a turn.
      this.angles.set(-Math.atan2(bird.climb, bird.speed), bird.heading, -bird.bank);
      this.matrix.compose(this.position, this.rotation.setFromEuler(this.angles), this.scale).multiply(this.model);
      this.mesh.setMatrixAt(index, this.matrix);
      wingWeights(this.weights, bird.flapPhase, bird.flapEffort);
      this.mesh.setMorphAt(index, this.pose);
      index += 1;
    }
    this.mesh.count = index;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.morphTexture) this.mesh.morphTexture.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
  }
}
