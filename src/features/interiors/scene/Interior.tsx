import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { BufferGeometry, CanvasTexture, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, type Camera, type Group, type Scene, type Texture, type WebGLRenderer } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { QualityProfile } from "@/features/world/config/quality";
import { useWorldStore } from "@/features/world/store/worldStore";
import type { LightMode } from "@/three/lighting/atmosphere";
import { assetUrl, MODEL_ASSETS, type AssetId } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { useDisposables } from "@/three/utils/useDisposables";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useInteriorStore } from "../interiorStore";
import { hasCrew } from "../people/crew";
import { OfficePeople } from "../people/OfficePeople";
import { usePlan } from "../homes";
import { isHomeFurniture, RACK } from "../pieceSizes";
import { INTERIORS } from "../plans";
import { FLOOR_Y } from "../room";
import { SCREENS } from "../screens";
import { ATLAS } from "../screens/canvas";
import { laptopScreens } from "../screens/laptops";
import { siteOf } from "../sites";
import type { InteriorId, InteriorPlan, Screen, Slab } from "../types";
import { furnish } from "./furnish";
import { buildGrounding, buildShell, surfaceMaterial } from "./shell";
import { WindowViews } from "./WindowViews";

const EXPOSURE = 1.2;

/** Daylight through the windows and how much the lamps add, per time of day. `side` is +1 when the side windows face east. */
const SUN: Record<LightMode, { color: string; intensity: number; offset: readonly [number, number, number]; lamps: number; ambient: number }> = {
  day: { color: "#fff1dc", intensity: 3, offset: [8, 11, 14], lamps: 0.75, ambient: 1.15 },
  golden: { color: "#ffb36b", intensity: 3, offset: [12, 6.5, 12], lamps: 0.9, ambient: 0.9 },
  night: { color: "#9db8ff", intensity: 0.5, offset: [8, 10, 12], lamps: 1.05, ambient: 0.95 },
};

/** Between walls the lens comes much closer to things than in the street, where a far near-plane saves depth precision. */
const NEAR = 0.08;

function setNear(camera: Camera, near: number): void {
  if (!(camera instanceof PerspectiveCamera)) return;
  camera.near = near;
  camera.updateProjectionMatrix();
}

/** The room has its own exposure and takes only a little of the sky's ambient light. */
function adjust(gl: WebGLRenderer, scene: Scene, environment: number): () => void {
  const previous = { exposure: gl.toneMappingExposure, environment: scene.environmentIntensity };
  gl.toneMappingExposure = EXPOSURE;
  scene.environmentIntensity = environment;
  return () => {
    gl.toneMappingExposure = previous.exposure;
    scene.environmentIntensity = previous.environment;
  };
}

function Lighting({ plan, light, profile }: { plan: InteriorPlan; light: LightMode; profile: QualityProfile }) {
  const { gl, scene, camera } = useThree();
  useLayoutEffect(() => adjust(gl, scene, plan.ambient.environment), [gl, scene, plan, light]);
  useLayoutEffect(() => {
    const near = camera instanceof PerspectiveCamera ? camera.near : NEAR;
    setNear(camera, NEAR);
    return () => setNear(camera, near);
  }, [camera]);
  const sun = SUN[light];
  const side = plan.windows.some((w) => w.wall === "east") ? 1 : -1;
  const reach = Math.max(plan.width, plan.depth) / 2 + 3;
  // Every lamp costs on every pixel: a slow GPU gets two of them and more plain light.
  const lamps = profile.tier === "low" ? plan.lamps.slice(0, 2) : plan.lamps;
  const fill = profile.tier === "low" ? 1.9 : 1;
  return (
    <>
      <hemisphereLight args={[plan.ambient.sky, plan.ambient.ground, plan.ambient.intensity * sun.ambient * fill]} />
      <directionalLight
        color={sun.color}
        intensity={sun.intensity}
        position={[sun.offset[0] * side, sun.offset[1], sun.offset[2]]}
        castShadow={profile.shadows}
        shadow-mapSize={[profile.shadowMapSize || 512, profile.shadowMapSize || 512]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
      />
      {lamps.map((lamp) => (
        <pointLight key={`${lamp.x}:${lamp.z}`} position={[lamp.x, lamp.y, lamp.z]} color={lamp.color} intensity={lamp.intensity * sun.lamps} distance={lamp.distance} decay={2} />
      ))}
    </>
  );
}

/** Server racks have no ready-made model: plain boxes whose front is drawn like the screens. */
function rackSlabs(plan: InteriorPlan): Slab[] {
  return plan.racks.map(({ x, z, rot }) => {
    const [hx, hz] = Math.abs(rot) === 90 ? [RACK.depth / 2, RACK.width / 2] : [RACK.width / 2, RACK.depth / 2];
    return { surface: "metal", min: [x - hx, 0, z - hz], max: [x + hx, RACK.height, z + hz] };
  });
}

function rackScreens(plan: InteriorPlan): Screen[] {
  return plan.racks.map(({ x, z, rot }) => {
    const turn = (rot * Math.PI) / 180;
    const out = RACK.depth / 2 + 0.004;
    return { tile: "rack", x: x + Math.sin(turn) * out, y: RACK.height / 2, z: z + Math.cos(turn) * out, rot, width: RACK.width - 0.08, height: RACK.height - 0.1, lit: true };
  });
}

/** Quads over the room's one canvas, merged. */
function screenGeometry(plan: InteriorPlan, screens: readonly Screen[]): BufferGeometry | null {
  if (screens.length === 0) return null;
  const { tiles } = SCREENS[plan.id];
  return mergeGeometries(
    screens.map((s) => {
      const tile = tiles[s.tile];
      if (!tile) throw new Error(`${plan.id}: no picture ${s.tile}`);
      const geometry = new PlaneGeometry(s.width, s.height);
      const uv = geometry.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (tile.x + uv.getX(i) * tile.w) / ATLAS, 1 - (tile.y + (1 - uv.getY(i)) * tile.h) / ATLAS);
      return geometry.rotateX((-(s.tilt ?? 0) * Math.PI) / 180).rotateY((s.rot * Math.PI) / 180).translate(s.x, s.y, s.z);
    }),
  );
}

function drawAtlas(id: InteriorId, texture: Texture): void {
  const ctx = (texture.image as HTMLCanvasElement).getContext("2d");
  if (!ctx) return;
  SCREENS[id].draw(ctx);
  texture.needsUpdate = true;
}

function createAtlas(id: InteriorId): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  drawAtlas(id, texture);
  return texture;
}

function Screens({ plan }: { plan: InteriorPlan }) {
  const { atlas, lit, boards, litMaterial, boardMaterial } = useDisposables(() => {
    const atlas = createAtlas(plan.id);
    const all = [...plan.screens, ...rackScreens(plan), ...laptopScreens(plan)];
    return {
      atlas,
      lit: screenGeometry(plan, all.filter((s) => s.lit)) ?? new BufferGeometry(),
      boards: screenGeometry(plan, all.filter((s) => !s.lit)) ?? new BufferGeometry(),
      litMaterial: new MeshBasicMaterial({ map: atlas, color: "#e6e6e6" }),
      boardMaterial: new MeshStandardMaterial({ map: atlas, roughness: 0.35 }),
    };
  });
  // The page's own font may still be loading on the first visit: draw once more when it is there.
  useEffect(() => {
    let live = true;
    void document.fonts?.load("600 20px 'Chakra Petch'").then(() => live && drawAtlas(plan.id, atlas));
    return () => {
      live = false;
    };
  }, [plan, atlas]);
  return (
    <>
      <mesh name="office-screens" geometry={lit} material={litMaterial} />
      <mesh name="office-boards" geometry={boards} material={boardMaterial} receiveShadow />
    </>
  );
}

function Shell({ plan, shadows }: { plan: InteriorPlan; shadows: boolean }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[plan.asset]));
  const { shell, grounding, groundingMaterial } = useDisposables(() => {
    const withRacks: InteriorPlan = { ...plan, slabs: [...plan.slabs, ...rackSlabs(plan)] };
    const parts = buildShell(withRacks).map(({ surface, geometry }) => {
      const style = plan.surfaces[surface];
      if (!style) throw new Error(`${plan.id}: no surface ${surface}`);
      return { surface, geometry, ...surfaceMaterial(style, scene), solid: !style.glow && style.opacity === undefined };
    });
    return {
      shell: {
        parts,
        dispose: () => {
          for (const part of parts) {
            part.geometry.dispose();
            part.material.dispose();
            part.textures.forEach((texture) => texture.dispose());
          }
        },
      },
      grounding: buildGrounding(plan),
      groundingMaterial: new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    };
  });
  return (
    <>
      {shell.parts.map(({ surface, geometry, material, solid }) => (
        <mesh key={surface} name={`office-shell-${surface}`} geometry={geometry} material={material} castShadow={shadows && solid} receiveShadow={shadows && solid} />
      ))}
      <mesh name="office-grounding" geometry={grounding} material={groundingMaterial} />
    </>
  );
}

/** The pieces of the plan that are in this file. */
function Furniture({ plan, asset, shadows }: { plan: InteriorPlan; asset: AssetId; shadows: boolean }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[asset]));
  const pieces = useMemo(() => (plan.extra ? plan.furniture.filter((p) => isHomeFurniture(p.piece) === (asset === plan.extra)) : plan.furniture), [plan, asset]);
  const groupRef = useRef<Group>(null);
  // Lamps share one warm white; the second file has a fire, an aquarium and lit fans, which keep their own colours.
  const { glow } = useDisposables(() => ({ glow: new MeshBasicMaterial({ ...(asset === "homeFurniture" ? { vertexColors: true } : { color: "#ffedcf" }), toneMapped: false }) }));
  useLayoutEffect(() => {
    const furniture = furnish(scene, pieces, glow, shadows);
    groupRef.current?.add(...furniture.meshes);
    return furniture.dispose;
  }, [scene, pieces, glow, shadows]);
  return <group ref={groupRef} name="office-furniture" />;
}

/** Counts itself while a file is still on its way. */
function Pending({ count }: { count: RefObject<number> }) {
  useLayoutEffect(() => track(count), [count]);
  return null;
}
function track(count: RefObject<number>): () => void {
  count.current += 1;
  return () => {
    count.current -= 1;
  };
}

interface InteriorProps {
  id: InteriorId;
  light: LightMode;
  profile: QualityProfile;
  cityRef: RefObject<Group | null>;
  playerRef: RefObject<Group | null>;
  reducedMotion: boolean;
}

/** One office: its shell, furniture, screens, lamps and the view from its windows. Exists only while the player is in it. */
export function Interior({ id, light, profile, cityRef, playerRef, reducedMotion }: InteriorProps) {
  const plan = usePlan(id);
  const [cx, cz] = siteOf(id).center;
  const roomRef = useRef<Group>(null);
  const loaded = useWorldStore((s) => Object.values(s.assets).filter((a) => a.status === "loaded").length);
  const frames = useRef(-1);
  const pending = useRef(0);
  const onTaken = useCallback(() => {
    if (frames.current < 0) frames.current = 0;
  }, []);
  // The first frames compile shaders and upload textures: the screen stays dark for them.
  useFrame(() => {
    if (frames.current < 0 || frames.current > 4 || pending.current > 0) return;
    if (++frames.current === 4) useInteriorStore.getState().ready();
  });
  const signs = useMemo(() => plan.signs, [plan]);

  return (
    <group ref={roomRef} name={`interior-${id}`} position={[cx, FLOOR_Y, cz]}>
      <Lighting plan={plan} light={light} profile={profile} />
      {/* Bought furniture can come and go while the player sits at the computer: shell and screens are then built again. */}
      <Shell key={`shell:${plan.look}`} plan={plan} shadows={profile.shadows} />
      <Furniture plan={plan} asset={plan.asset} shadows={profile.shadows} />
      {plan.extra && (
        <Suspense fallback={<Pending count={pending} />}>
          <Furniture plan={plan} asset={plan.extra} shadows={profile.shadows} />
        </Suspense>
      )}
      <Screens key={`screens:${plan.look}`} plan={plan} />
      {signs.map((s) => (
        <Text key={s.text} font={fontUrl} position={[s.x, s.y, s.z]} rotation-y={(s.rot * Math.PI) / 180} fontSize={s.size} color={s.color} anchorX="center" anchorY="middle" material-toneMapped={false}>
          {s.text}
        </Text>
      ))}
      {/* People move in world coordinates, like the player. Without their file the office is simply empty. */}
      <group position={[-cx, -FLOOR_Y, -cz]}>
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            {hasCrew(id) && <OfficePeople id={id} profile={profile} playerRef={playerRef} reducedMotion={reducedMotion} />}
          </Suspense>
        </ErrorBoundary>
      </group>
      <WindowViews plan={INTERIORS[id]} cityRef={cityRef} roomRef={roomRef} playerRef={playerRef} scenery={`${light}:${loaded}`} onTaken={onTaken} />
    </group>
  );
}
