import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Group, Matrix4, Mesh, Quaternion, Texture, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ARCHETYPES, type ArchetypeId } from "@/features/company-interiors/data/archetypes";
import { InteriorMaterials } from "@/features/company-interiors/systems/interiorMaterials";
import { partsOf } from "@/features/company-interiors/systems/interiorView";
import { playerSpot } from "@/features/character/playerSpot";
import { useGarageStore } from "@/features/garage/store";
import { GESTURE_SECONDS } from "@/features/world/people/look";
import { PeopleBatch, type Figure } from "@/features/world/people/peopleBatch";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import type { MaterialLibrary } from "@/three/materials/materialLibrary";
import type { SurfaceGroup } from "@/three/materials/surfaceGroups";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import type { QualityProfile } from "../../config/quality";
import type { KitPiece } from "./interior";
import type { DealerMaker } from "./lots";
import { lit, shapeOf } from "./showBatch";
import type { Site } from "./site";

/** Dark wood and leather, light and cool, or warm and bright. */
const STYLE: Record<DealerMaker, ArchetypeId> = { mercedes: "enterprise", bmw: "research", chevrolet: "academic" };
const BRIGHTNESS = 1.9;
const UP = new Vector3(0, 1, 0);
/** The doors open for somebody this near, metres, and take about half a second. */
const DOOR_REACH = 3.4;
const DOOR_RATE = 5;
/** Within this distance somebody standing turns to the visitor and greets. */
const NOTICE = 4.2;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const styleOf = (site: Site): ArchetypeId => STYLE[site.lot.maker];

interface Room {
  group: Group;
  leaves: { node: Group; closed: number; slide: number }[];
  open: number;
  dispose: () => void;
}

function pieceOf(kit: Object3D, name: KitPiece): Object3D {
  const node = kit.getObjectByName(name);
  if (!node) throw new Error(`The office kit has no ${name}`);
  return node;
}

/** Furniture as one mesh per kind of surface, and the leaves of the door, in the axes of the building. */
function buildRoom(site: Site, kit: Object3D, shell: Object3D, library: MaterialLibrary): Room {
  const { inside } = site;
  const archetype = ARCHETYPES[styleOf(site)];
  const unused = new Texture();
  const materials = new InteriorMaterials(library, { texture: unused, scale: 1 }, archetype, BRIGHTNESS);
  const own: (BufferGeometry | MeshStandardMaterial | Texture)[] = [unused];
  const group = new Group();
  group.position.set(...at(site));
  group.rotation.y = site.lot.yaw;

  const meshOf = (surface: SurfaceGroup, geometry: BufferGeometry): Mesh => {
    const { count } = geometry.getAttribute("position");
    own.push(geometry);
    const mesh = new Mesh(geometry, materials.get(surface, false));
    mesh.name = `showroom-${surface}`;
    mesh.receiveShadow = true;
    if (surface === "glass") mesh.renderOrder = 1;
    if (count === 0) mesh.visible = false;
    return mesh;
  };

  const surfaces = new Map<SurfaceGroup, BufferGeometry[]>();
  const pieces = new Map([...new Set(inside.furniture.map((f) => f.piece))].map((name) => [name, partsOf(pieceOf(kit, name), library, "occlusion", archetype.materials)]));
  const [spot, turn, one] = [new Vector3(), new Quaternion(), new Vector3(1, 1, 1)];
  for (const { piece, x, z, y = 0, rot = 0 } of inside.furniture) {
    const matrix = new Matrix4().compose(spot.set(x, inside.floor + y, z), turn.setFromAxisAngle(UP, radians(rot)), one);
    for (const [surface, geometry] of pieces.get(piece)!) surfaces.set(surface, [...(surfaces.get(surface) ?? []), geometry.clone().applyMatrix4(matrix)]);
  }
  for (const [surface, list] of surfaces) {
    const merged = mergeGeometries(list);
    for (const geometry of list) geometry.dispose();
    if (!merged) throw new Error(`showroom: could not merge ${surface}`);
    group.add(meshOf(surface, merged));
  }
  for (const parts of pieces.values()) for (const geometry of parts.values()) geometry.dispose();

  const leaves = inside.door.leaves.map(({ piece, x, z, turn: degrees, slide }) => {
    const node = new Group();
    node.position.set(x, piece === "entrance-leaf" ? inside.slab.top : 0, z);
    node.rotation.y = radians(degrees);
    if (piece === "entrance-leaf") for (const [surface, geometry] of partsOf(pieceOf(kit, piece), library, "occlusion", {})) node.add(meshOf(surface, geometry));
    else {
      shell.updateMatrixWorld(true);
      shell.traverse((source) => {
        if (!(source instanceof Mesh) || !source.name.startsWith(`${piece}__`)) return;
        const pane = source.name.endsWith("__pane");
        const mesh = new Mesh(shapeOf(source, false), lit(source.material as MeshStandardMaterial, false, false));
        if (pane) mesh.renderOrder = 2;
        own.push(mesh.geometry, mesh.material);
        node.add(mesh);
      });
    }
    group.add(node);
    return { node, closed: x, slide };
  });
  return {
    group,
    leaves,
    open: 0,
    dispose: () => {
      group.removeFromParent();
      materials.dispose();
      for (const thing of own) thing.dispose();
    },
  };
}

const at = ({ inWorld, level }: Site): [number, number, number] => {
  const [x, z] = inWorld(0, 0);
  return [x, level, z];
};

function stepDoor(room: Room, site: Site, delta: number): void {
  const player = playerSpot();
  const [x, z] = site.inWorld(site.inside.door.x, site.inside.door.z);
  const wanted = player && Math.hypot(player.x - x, player.z - z) < DOOR_REACH ? 1 : 0;
  room.open += (wanted - room.open) * (1 - Math.exp(-delta * DOOR_RATE));
  for (const { node, closed, slide } of room.leaves) node.position.x = closed + slide * room.open;
}

// ── Staff ────────────────────────────────────────────────────────────────────────────────────────

interface Employee extends Figure {
  id: string;
  rest: number;
  near: boolean;
}

function hire({ inside, inWorld, lot }: Site): Employee[] {
  return inside.staff.map(({ id, x, z, rot, seated, look }, i) => {
    const [wx, wz] = inWorld(x, z);
    const rest = lot.yaw + radians(rot);
    return { id, look, x: wx, z: wz, heading: rest, rest, near: false, gait: 0, moving: 0, idle: i * 1.7, gesture: null, gestureTime: 0, gestureWeight: 0, opacity: 1, seated: seated ?? false };
  });
}

/** Breathing goes on by itself; whoever stands turns to a visitor, waves once, and talks while spoken to. */
function stepEmployee(p: Employee, talking: boolean, delta: number): void {
  p.idle += delta;
  if (p.seated) return;
  const player = playerSpot();
  const [dx, dz] = player ? [player.x - p.x, player.z - p.z] : [Infinity, Infinity];
  const near = Math.hypot(dx, dz) < NOTICE;
  const wanted = near ? Math.atan2(dx, dz) : p.rest;
  const turn = ((((wanted - p.heading) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  p.heading += turn * (1 - Math.exp(-delta * 4));
  if (talking && p.gesture !== "Talk") [p.gesture, p.gestureTime] = ["Talk", 0];
  else if (near && !p.near) [p.gesture, p.gestureTime] = ["Wave", 0];
  p.near = near;
  if (p.gesture) {
    const length = GESTURE_SECONDS[p.look.rig][p.gesture];
    p.gestureTime += delta;
    if (p.gestureTime > length) {
      if (talking) p.gestureTime -= length;
      else p.gesture = null;
    }
  }
  p.gestureWeight += ((p.gesture ? 1 : 0) - p.gestureWeight) * (1 - Math.exp(-delta * 8));
}

function Staff({ site, profile }: { site: Site; profile: QualityProfile }) {
  const { scene, animations } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  const group = useRef<Group>(null);
  const team = useRef<{ people: Employee[]; batch: PeopleBatch } | null>(null);
  const { shadows, peopleDetailReach } = profile;
  useLayoutEffect(() => {
    const people = hire(site);
    const batch = new PeopleBatch(scene, animations, people, {
      castShadow: shadows,
      detailReach: Math.min(peopleDetailReach, 16),
      contactOpacity: 0.4,
      groundAt: () => site.level + site.inside.floor,
      seated: true,
    });
    group.current?.add(batch.mesh, batch.contact);
    team.current = { people, batch };
    return () => {
      team.current = null;
      batch.dispose();
    };
  }, [scene, animations, site, shadows, peopleDetailReach]);
  useFrame(({ camera }, delta) => {
    if (!team.current) return;
    const { view } = useGarageStore.getState();
    const addressed = view?.kind === "talk" ? view.staffId : null;
    const step = Math.min(delta, 0.1);
    for (const p of team.current.people) stepEmployee(p, p.id === addressed, step);
    team.current.batch.update(team.current.people, camera.position, step);
  });
  return <group ref={group} name="showroom-staff" />;
}

function Furniture({ site, profile }: { site: Site; profile: QualityProfile }) {
  const kit = useManagedGLTF(assetUrl(MODEL_ASSETS.officeKit)).scene;
  const shell = useManagedGLTF(assetUrl(MODEL_ASSETS[site.asset])).scene;
  const library = useMaterialLibrary(profile.surfaceDetail);
  const host = useRef<Group>(null);
  const room = useRef<Room | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const made = buildRoom(site, kit, shell, library);
    host.current?.add(made.group);
    room.current = made;
    invalidate();
    return () => {
      room.current = null;
      made.dispose();
    };
  }, [site, kit, shell, library, invalidate]);
  useFrame((_, delta) => {
    if (room.current) stepDoor(room.current, site, Math.min(delta, 0.1));
  });
  return <group ref={host} name="showroom-room" />;
}

/** What is inside the glass: furniture, sliding doors and the staff. Mounted only when somebody could see it. */
export function Showroom({ site, profile }: { site: Site; profile: QualityProfile }) {
  return (
    <>
      <Furniture key={profile.surfaceDetail} site={site} profile={profile} />
      <Staff site={site} profile={profile} />
    </>
  );
}

