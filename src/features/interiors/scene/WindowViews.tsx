import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { PerspectiveCamera, PlaneGeometry, ShaderMaterial, SRGBColorSpace, WebGLRenderTarget, type Group, type Object3D, type Scene, type Texture, type WebGLRenderer } from "three";
import { useDisposables } from "@/three/utils/useDisposables";
import { FLOOR_Y, openingsOf } from "../room";
import { siteOf } from "../sites";
import type { InteriorPlan, WallSide } from "../types";

const SIDES: readonly WallSide[] = ["south", "north", "east", "west"];
const TURN: Record<WallSide, number> = { south: 0, east: 90, north: 180, west: -90 };
const EYE = 1.7;
/** The picture hangs this far outside the wall and is this large, so a step sideways moves the view as it should. */
const DISTANCE = 14;
const SIZE = { width: 60, height: 26 } as const;
const PIXELS = { width: 2048, height: 888 } as const;
/** Frames before the picture is taken: the city must have caught up with a change of light. */
const SETTLE = 3;

interface View {
  camera: PerspectiveCamera;
  target: WebGLRenderTarget;
  material: ShaderMaterial;
  position: [number, number, number];
  rotation: number;
}

/**
 * A picture that three.js draws exactly as it draws the screen (see ScenePost): in any other the city would need all of its
 * fifty and more shader programs a second time, ten seconds and more of standstill at the first door.
 */
function createPicture(): WebGLRenderTarget {
  const target = new WebGLRenderTarget(PIXELS.width, PIXELS.height, { samples: 4, colorSpace: SRGBColorSpace });
  target.texture.internalFormat = "RGBA8";
  return Object.assign(target, { isXRRenderTarget: true });
}

/** Shows such a picture as it is: its colours are the ones for the screen already. */
const createPane = (map: Texture) =>
  new ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; varying vec2 vAt; void main() { gl_FragColor = vec4(texture2D(map, vAt).rgb, 1.0); }",
    toneMapped: false,
  });

/** Draws the city once into each picture, without the room, the player and people caught in mid-step. */
function photograph(gl: WebGLRenderer, scene: Scene, views: readonly View[], city: Object3D, hidden: readonly (Object3D | null)[]): void {
  const shown = hidden.map((o) => o?.visible ?? false);
  const { environmentIntensity } = scene;
  const previous = gl.getRenderTarget();
  hidden.forEach((o) => o && (o.visible = false));
  city.visible = true;
  scene.environmentIntensity = 1;
  for (const view of views) {
    gl.setRenderTarget(view.target);
    gl.clear();
    gl.render(scene, view.camera);
  }
  gl.setRenderTarget(previous);
  scene.environmentIntensity = environmentIntensity;
  city.visible = false;
  hidden.forEach((o, i) => o && (o.visible = shown[i]!));
}

interface WindowViewsProps {
  plan: InteriorPlan;
  cityRef: RefObject<Group | null>;
  roomRef: RefObject<Group | null>;
  playerRef: RefObject<Group | null>;
  /** Changes when the city outside looks different (time of day, models that finished loading). */
  scenery: string;
  onTaken: () => void;
}

/**
 * What the windows look out at: the real city at this time of day, photographed once from the building's own front. The
 * city itself is not drawn while the player is inside.
 */
export function WindowViews({ plan, cityRef, roomRef, playerRef, scenery, onTaken }: WindowViewsProps) {
  const { cameras, geometry } = useDisposables(() => {
    const { center, size } = siteOf(plan.id);
    const views = SIDES.filter((side) => openingsOf(plan, side).length > 0).map((side): View => {
      const turn = (TURN[side] * Math.PI) / 180;
      const [nx, nz] = [Math.sin(turn), Math.cos(turn)];
      const flat = nx === 0 || Math.abs(nz) > 0.5;
      const camera = new PerspectiveCamera((2 * Math.atan(SIZE.height / 2 / DISTANCE) * 180) / Math.PI, SIZE.width / SIZE.height, 0.2, 700);
      const facade = (flat ? size[1] : size[0]) / 2 + 0.4;
      camera.position.set(center[0] + nx * facade, FLOOR_Y + EYE, center[1] + nz * facade);
      camera.rotation.set(0, turn + Math.PI, 0);
      camera.updateMatrixWorld();
      const target = createPicture();
      const wall = (flat ? plan.depth : plan.width) / 2;
      return {
        camera,
        target,
        material: createPane(target.texture),
        position: [nx * (wall + DISTANCE), EYE, nz * (wall + DISTANCE)],
        rotation: turn + Math.PI,
      };
    });
    return {
      cameras: {
        views,
        dispose: () => {
          for (const view of views) {
            view.target.dispose();
            view.material.dispose();
          }
        },
      },
      geometry: new PlaneGeometry(SIZE.width, SIZE.height),
    };
  });
  const state = useRef({ scenery: "", frames: 0 });
  const taken = useMemo(() => ({ done: "" }), []);

  useFrame(({ gl, scene }) => {
    if (state.current.scenery !== scenery) state.current = { scenery, frames: 0 };
    if (!cityRef.current || taken.done === scenery || ++state.current.frames < SETTLE) return;
    photograph(gl, scene, cameras.views, cityRef.current, [roomRef.current, playerRef.current, scene.getObjectByName("people") ?? null]);
    state.current.frames = 0;
    markTaken(taken, scenery);
    onTaken();
  });

  return cameras.views.map((view) => (
    <mesh key={view.rotation} name="window-view" geometry={geometry} material={view.material} position={view.position} rotation-y={view.rotation} />
  ));
}

function markTaken(taken: { done: string }, scenery: string): void {
  taken.done = scenery;
}
