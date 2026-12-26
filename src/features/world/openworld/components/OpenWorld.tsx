import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CircleGeometry, Mesh, type BufferGeometry, type Group, type Object3D } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { KitInstances } from "@/three/kit/KitInstances";
import type { KitDrawOptions } from "@/three/kit/kitBatches";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { SeeThrough } from "@/three/materials/seeThrough";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import { buildBackendBatches } from "../../backend/backendBatches";
import { useBackendMaterials } from "../../backend/useBackendMaterials";
import type { QualityProfile } from "../../config/quality";
import { openLayout } from "../layout";
import { roadMaterial, terrainMaterial, waterMaterial } from "../materials";
import { MeshBuilder } from "../meshBuilder";
import { ROUNDABOUTS } from "../plan";
import { buildRoads, buildWater, type RoadLayer } from "../roadGeometry";
import { buildSectors, nextSectors, stepSectors, VIEW, type Sector } from "../sectors";
import { baseHeight } from "../terrain";
import { AreaLabels } from "./AreaLabels";
import { Decor } from "./Decor";
import { Dealerships } from "../dealerships/Dealerships";
import { Posters } from "./Posters";
import { buildTile, TERRAIN_TILES } from "../terrainGeometry";

interface OpenWorldProps {
  profile: QualityProfile;
  /** Player to load the surroundings of, and to keep in view through the trees; null in tour mode. */
  followRef: RefObject<Object3D | null> | null;
}

/** Squares on the side of a tile of ground, near and remote. */
const CELLS: Record<QualityProfile["tier"], readonly [number, number]> = { low: [40, 12], medium: [60, 15], high: [75, 20] };

/** Hills, banks and mountains around the city. Tiles are made nearest first, one per frame, so entering stays smooth. */
function Terrain({ profile, followRef }: OpenWorldProps) {
  const library = useMaterialLibrary(profile.surfaceDetail);
  const invalidate = useThree((s) => s.invalidate);
  const { material } = useDisposables(() => ({ material: terrainMaterial(library) }));
  const group = useRef<Group>(null);
  const waiting = useRef<(typeof TERRAIN_TILES)[number][]>([]);
  const [near, remote] = CELLS[profile.tier];

  useLayoutEffect(() => {
    const host = group.current;
    const { x, z } = followRef?.current?.position ?? { x: 0, z: 0 };
    waiting.current = [...TERRAIN_TILES].sort((a, b) => Math.hypot(b.x - x, b.z - z) - Math.hypot(a.x - x, a.z - z));
    invalidate();
    return () => {
      for (const child of [...(host?.children ?? [])]) {
        child.removeFromParent();
        (child as Mesh<BufferGeometry>).geometry.dispose();
      }
    };
  }, [near, remote, followRef, invalidate]);

  useFrame((_, delta) => {
    const host = group.current;
    if (!host || waiting.current.length === 0) return;
    // A slow screen gets more tiles in one frame: ground must not come long after the trees on it.
    const until = performance.now() + Math.min(60, Math.max(6, delta * 300));
    do {
      const tile = waiting.current.pop()!;
      const mesh = new Mesh(buildTile(tile, tile.remote ? remote : near), material);
      mesh.receiveShadow = !tile.remote;
      mesh.matrixAutoUpdate = false;
      host.add(mesh);
    } while (waiting.current.length > 0 && performance.now() < until);
    invalidate();
  });
  return <group ref={group} name="open-terrain" />;
}

function Roads({ profile }: { profile: QualityProfile }) {
  const library = useMaterialLibrary(profile.surfaceDetail);
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const materials = new Map<RoadLayer, ReturnType<typeof roadMaterial>>();
    const meshes = buildRoads().map(({ layer, geometry }) => {
      if (!materials.has(layer)) materials.set(layer, roadMaterial(layer, library));
      const mesh = new Mesh(geometry, materials.get(layer));
      mesh.name = `open-${layer}`;
      mesh.receiveShadow = true;
      mesh.castShadow = profile.shadows && (layer === "concrete" || layer === "metal");
      mesh.matrixAutoUpdate = false;
      return mesh;
    });
    group.current?.add(...meshes);
    invalidate();
    return () => {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      for (const material of materials.values()) material.dispose();
    };
  }, [library, profile.shadows, invalidate]);
  return <group ref={group} name="open-roads" />;
}

function Water() {
  const { geometry, material } = useDisposables(() => ({ geometry: buildWater(), material: waterMaterial() }));
  return <mesh name="open-water" geometry={geometry} material={material} receiveShadow />;
}

/** Grass on the islands of the roundabouts, and the foundations that level the buildings on sloping ground. */
function Plots({ profile }: { profile: QualityProfile }) {
  const library = useMaterialLibrary(profile.surfaceDetail);
  const parts = useDisposables(() => {
    const plinths = new MeshBuilder();
    for (const b of openLayout().blocks) plinths.beam([b.x, b.foot, b.z], [b.x, b.y + 0.02, b.z], b.width + 1.6, b.depth + 1.6);
    for (const s of openLayout().decor.slabs) {
      const [ux, uz] = [(Math.cos(s.yaw) * s.width) / 2, (-Math.sin(s.yaw) * s.width) / 2];
      const middle = (s.foot + s.top) / 2;
      plinths.beam([s.x - ux, middle, s.z - uz], [s.x + ux, middle, s.z + uz], s.depth, s.top - s.foot);
    }
    return { plinths: plinths.build(), stone: roadMaterial("kerb", library), island: new CircleGeometry(ROUNDABOUTS[0]!.island - 0.9, 40).rotateX(-Math.PI / 2), grass: terrainMaterial(library) };
  });
  return (
    <>
      <mesh name="open-plinths" geometry={parts.plinths} material={parts.stone} receiveShadow />
      {ROUNDABOUTS.map((r) => (
        <mesh key={r.id} geometry={parts.island} material={parts.grass} position={[r.x, baseHeight(r.x, r.z) + 0.39, r.z]} receiveShadow />
      ))}
    </>
  );
}

/** Towers of the business quarter, from the Backend District's own set of models. */
function Towers({ profile }: { profile: QualityProfile }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.backendDistrict));
  const materials = useBackendMaterials();
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const batches = buildBackendBatches(scene, openLayout().towers, materials, "open-set-piece");
    for (const mesh of batches.meshes) mesh.castShadow = profile.shadows && mesh.name.endsWith("BK_Body");
    group.current?.add(...batches.meshes);
    invalidate();
    return batches.dispose;
  }, [scene, materials, profile.shadows, invalidate]);
  return <group ref={group} name="open-set-pieces" />;
}

const PROP_REACH: Record<string, number> = { Bush: 78, Bench: 80, Bin: 60, Plaza_Lamp: 130, Street_Light: 170 };

function Sectors({ profile, followRef }: OpenWorldProps) {
  const { tier } = profile;
  const sectors = useMemo(() => buildSectors(tier), [tier]);
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const [seeThrough] = useState(() => new SeeThrough());
  const wait = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  const [buildingDraw, propDraw] = useMemo((): [KitDrawOptions, KitDrawOptions] => {
    const view = VIEW[tier];
    const scale = tier === "low" ? 0.5 : 1;
    return [
      { castShadow: profile.shadows, shadowless: ["plain"], plainFoliage: true, reach: () => view.building },
      {
        castShadow: profile.shadows,
        prepareMaterial: (group, material) => {
          if (group === "foliage") seeThrough.apply(material);
        },
        reach: (piece) => (PROP_REACH[piece] ? PROP_REACH[piece] * scale : view.tree),
      },
    ];
  }, [tier, profile.shadows, seeThrough]);

  useFrame(({ camera }, delta) => {
    const player = followRef?.current?.position ?? null;
    seeThrough.update(camera, player);
    wait.current -= delta;
    if (wait.current > 0) return;
    wait.current = 0.4;
    const { x, z } = player ?? camera.position;
    const wanted = nextSectors(sectors, loaded, x, z, VIEW[tier].building);
    if (wanted === loaded) return;
    const next = stepSectors(sectors, loaded, wanted, x, z);
    setLoaded(next);
    if (next === wanted) return;
    wait.current = 0; // the next one in the next frame
    invalidate();
  });

  return (
    <group name="open-sectors">
      {sectors.filter((s) => loaded.has(s.id)).map((s) => <SectorPieces key={`${tier}:${s.id}`} sector={s} buildings={buildingDraw} props={propDraw} profile={profile} />)}
    </group>
  );
}

function SectorPieces({ sector, buildings, props, profile }: { sector: Sector; buildings: KitDrawOptions; props: KitDrawOptions; profile: QualityProfile }) {
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        {sector.buildings.length > 0 && <KitInstances name={`open-buildings-${sector.id}`} url={assetUrl(MODEL_ASSETS.buildingKit)} placements={sector.buildings} draw={buildings} detail={profile.surfaceDetail} />}
        {sector.props.length > 0 && <KitInstances name={`open-props-${sector.id}`} url={assetUrl(MODEL_ASSETS.streetProps)} placements={sector.props} draw={props} detail={profile.surfaceDetail} />}
      </Suspense>
    </ErrorBoundary>
  );
}

/** The land around the old city: terrain, water, roads, bridges, parks and the new quarters. */
export function OpenWorld({ profile, followRef }: OpenWorldProps) {
  return (
    <group name="open-world">
      <Suspense fallback={null}>
        <Terrain key={`terrain-${profile.surfaceDetail}`} profile={profile} followRef={followRef} />
        <Roads profile={profile} />
        <Water />
        <Plots key={`plots-${profile.surfaceDetail}`} profile={profile} />
      </Suspense>
      <Sectors profile={profile} followRef={followRef} />
      <Suspense fallback={null}>
        <AreaLabels />
      </Suspense>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Towers profile={profile} />
        </Suspense>
      </ErrorBoundary>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Decor key={profile.tier} profile={profile} followRef={followRef} />
          <Posters />
        </Suspense>
      </ErrorBoundary>
      <Dealerships profile={profile} />
    </group>
  );
}
