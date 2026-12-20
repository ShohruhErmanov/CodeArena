import { Matrix4, Quaternion, Vector3 } from "three";

/** One placement of a third-party model: position in metres, yaw in radians about +Y, uniform scale. */
export interface PropTransform {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
}

/** World matrices for the placements of one model. */
export function propMatrices(transforms: readonly PropTransform[]): Matrix4[] {
  const up = new Vector3(0, 1, 0);
  return transforms.map((t) => new Matrix4().compose(new Vector3(t.x, t.y, t.z), new Quaternion().setFromAxisAngle(up, t.yaw), new Vector3(t.scale, t.scale, t.scale)));
}
