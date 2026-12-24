import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { SRGBColorSpace, TextureLoader, type Group, type Texture, type Vector3 } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { CharacterRuntime } from "@/features/character/runtime";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import type { QualityProfile } from "@/features/world/config/quality";
import { PeopleBatch } from "@/features/world/people/peopleBatch";
import type { Person } from "@/features/world/people/person";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { companyInterior, type CompanyInterior } from "../data/companies";
import { useInteriorStore } from "../store";
import { createInteriorLoop, runInteriorFrame } from "../systems/interiorLoop";
import { visibleFloors } from "../systems/floorsInView";
import { loadSimplifier } from "@/three/geometry/farVersion";
import { getSession, stationById } from "../systems/interiorState";
import { InteriorView } from "../systems/interiorView";
import { isDetailed, markFurnished } from "../systems/presence";
import { createStaff, stepStaff } from "../systems/staff";

interface InteriorSceneProps {
  profile: QualityProfile;
  runtime: CharacterRuntime;
  reducedMotion: boolean;
}

/** Runs the interiors in explore mode, after the cars and before the character and the cameras. */
export function InteriorSystem({ runtime, nodeRef }: { runtime: CharacterRuntime; nodeRef: RefObject<Group | null> }) {
  const loop = useRef(createInteriorLoop());
  useFrame((_, delta) => runInteriorFrame(loop.current, runtime, nodeRef.current, delta), -1);
  return null;
}

const lightmaps = new Map<string, Promise<Texture>>();

/** Baked light: a picture, so it comes with its own small cache. Suspends while loading, throws when it fails. */
function useLightmap(path: string): Texture {
  const url = assetUrl({ ...MODEL_ASSETS.officeKit, path });
  let promise = lightmaps.get(url);
  if (!promise) {
    promise = new TextureLoader().loadAsync(url).then((loaded) => {
      loaded.colorSpace = SRGBColorSpace;
      loaded.flipY = false;
      loaded.channel = 1;
      return loaded;
    });
    lightmaps.set(url, promise);
  }
  const texture = use(promise);
  useEffect(
    () => () => {
      texture.dispose();
      lightmaps.delete(url);
    },
    [texture, url],
  );
  return texture;
}

function Rooms({ company, profile, runtime }: { company: CompanyInterior } & Omit<InteriorSceneProps, "reducedMotion">) {
  const rooms = useManagedGLTF(assetUrl(MODEL_ASSETS[company.model])).scene;
  // Hooks cannot be conditional: a building with one kit asks for it twice, which is one file.
  const [first, second = first] = company.kits;
  const kit = useManagedGLTF(assetUrl(MODEL_ASSETS[first])).scene;
  const otherKit = useManagedGLTF(assetUrl(MODEL_ASSETS[second])).scene;
  const texture = useLightmap(profile.tier === "low" ? company.lightmap.pathLow : company.lightmap.path);
  const library = useMaterialLibrary(profile.surfaceDetail);
  const simplifier = use(loadSimplifier());
  const invalidate = useThree((s) => s.invalidate);
  const get = useThree((s) => s.get);
  const groupRef = useRef<Group>(null);
  const viewRef = useRef<InteriorView | null>(null);

  useLayoutEffect(() => {
    const session = getSession();
    if (!session || session.plan.company !== company) return;
    const view = new InteriorView(session, rooms, [kit, otherKit], library, { texture, scale: company.lightmap.scale }, simplifier);
    view.group.visible = false;
    groupRef.current?.add(view.group);
    viewRef.current = view;
    let mounted = true;
    const ready = () => {
      if (!mounted) return;
      markFurnished(company.id, true);
      useInteriorStore.getState().set({ load: "ready" });
      invalidate();
    };
    // Prepare the shaders first, so that the rooms do not stall the frame they appear in.
    const { gl, scene, camera } = get();
    gl.compileAsync(view.group, camera, scene).then(ready, ready);
    return () => {
      mounted = false;
      markFurnished(company.id, false);
      viewRef.current = null;
      view.dispose();
      const store = useInteriorStore.getState();
      if (store.companyId === company.id && store.load === "ready") store.set({ load: "loading" });
    };
  }, [company, rooms, kit, otherKit, library, texture, simplifier, invalidate, get]);

  useFrame(({ camera }) => {
    const view = viewRef.current;
    const session = getSession();
    if (view && session) showRooms(view, company.id, visibleFloors(session, runtime.character, profile.tier), camera.position, profile.furnitureDetailReach);
  });
  return <group ref={groupRef} />;
}

function showRooms(view: InteriorView, id: string, floors: readonly string[], camera: Vector3, reach: number): void {
  view.group.visible = isDetailed(id);
  if (!view.group.visible) return;
  view.showFloors(floors);
  view.showDetail(camera, reach);
  view.update();
}

/** Virtual staff, from the same models as the pedestrians. Without the file the offices are simply empty. */
function Staff({ company, profile, runtime, reducedMotion }: { company: CompanyInterior } & InteriorSceneProps) {
  const { scene, animations } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  const groupRef = useRef<Group>(null);
  const staffRef = useRef<{ people: Person[]; batch: PeopleBatch } | null>(null);
  useLayoutEffect(() => {
    const session = getSession();
    if (!session || session.plan.company !== company) return;
    const { layout } = session.plan;
    const people = createStaff(session);
    const heights = new Map(people.map((p, i) => [`${p.x},${p.z}`, layout.floors.find((f) => f.id === layout.staff[i]!.floor)!.y]));
    const batch = new PeopleBatch(scene, animations, people, {
      castShadow: false,
      detailReach: Math.min(profile.peopleDetailReach, 14),
      contactOpacity: 0.4,
      groundAt: (x, z) => heights.get(`${x},${z}`) ?? 0,
      seated: true,
    });
    groupRef.current?.add(batch.mesh, batch.contact);
    staffRef.current = { people, batch };
    return () => {
      staffRef.current = null;
      batch.dispose();
    };
  }, [scene, animations, company, profile.peopleDetailReach]);
  useFrame(({ camera }, delta) => {
    const staff = staffRef.current;
    const session = getSession();
    const group = groupRef.current;
    if (!staff || !session || !group) return;
    const store = useInteriorStore.getState();
    group.visible = isDetailed(company.id) && store.load === "ready";
    if (!group.visible) return;
    const addressed = stationById(useInteractionStore.getState().openId)?.object?.staff ?? null;
    const dt = Math.min(delta, 0.1);
    stepStaff(staff.people, session, store.phase === "inside" ? runtime.character : null, addressed, visibleFloors(session, runtime.character, profile.tier), reducedMotion ? 0 : dt);
    staff.batch.update(staff.people, camera.position, dt);
  });
  return <group ref={groupRef} name="interior-staff" />;
}

/** Rooms behind the doors: loaded when the player comes near, released far away, tried again on request. */
export function CompanyInteriors(props: InteriorSceneProps) {
  const id = useInteriorStore((s) => s.companyId);
  const attempt = useInteriorStore((s) => s.attempt);
  const company = id ? companyInterior(id) : undefined;
  const onError = useCallback(
    (error: Error) => {
      console.error("Company interior failed to load:", error.message);
      if (company) for (const asset of [MODEL_ASSETS[company.model], ...company.kits.map((id) => MODEL_ASSETS[id])]) useGLTF.clear(assetUrl(asset));
      lightmaps.clear();
      useInteriorStore.getState().set({ load: "error" });
    },
    [company],
  );
  if (!company) return null;
  return (
    <group name="company-interiors">
      <ErrorBoundary key={`${company.id}-${attempt}`} fallback={null} onError={onError}>
        <Suspense fallback={null}>
          <Rooms company={company} profile={props.profile} runtime={props.runtime} />
        </Suspense>
      </ErrorBoundary>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Staff company={company} {...props} />
        </Suspense>
      </ErrorBoundary>
    </group>
  );
}
