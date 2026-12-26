import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import type { Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import type { QualityProfile } from "../../config/quality";
import { roadMaterial } from "../materials";
import { MeshBuilder } from "../meshBuilder";
import { openGroundAt } from "../terrain";
import { VIEW } from "../sectors";
import { lotPoint, type Lot } from "./lots";
import { buildShow, showCars, type ShowBatches } from "./showBatch";
import { Showroom } from "./Showroom";
import { dealershipSites, type Site } from "./site";
import type { RoadLayer } from "../roadGeometry";
import { useDisposables } from "@/three/utils/useDisposables";

const LINE = 0.12;

/** Paving of a rectangle of the plot, following the ground in squares of about two metres. */
function pave(into: MeshBuilder, lot: Lot, u0: number, u1: number, v0: number, v1: number): void {
  const [nu, nv] = [Math.ceil((u1 - u0) / 2), Math.ceil((v1 - v0) / 2)];
  const at = (i: number, k: number) => {
    const [x, z] = lotPoint(lot, u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * k) / nv);
    return [x, openGroundAt(x, z), z] as const;
  };
  for (let i = 0; i < nu; i += 1) for (let k = 0; k < nv; k += 1) into.quad([at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)], [0, 1, 0]);
}

function buildGround({ lot, stands, lines }: Site) {
  const [asphalt, marking, kerb, bed] = [new MeshBuilder(), new MeshBuilder(), new MeshBuilder(), new MeshBuilder()];
  // The last centimetres of the way in belong to the pavement.
  pave(asphalt, lot, -lot.hx, lot.hx, -lot.hz, lot.hz);
  pave(asphalt, lot, -lot.drive.half, lot.drive.half, lot.hz, lot.hz + lot.drive.paved - 0.02);
  for (const [a, b] of lines) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dz);
    const [sx, sz] = [(-dz / l) * (LINE / 2), (dx / l) * (LINE / 2)];
    const y = openGroundAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.012;
    marking.quad([[a[0] + sx, y, a[1] + sz], [b[0] + sx, y, b[1] + sz], [b[0] - sx, y, b[1] - sz], [a[0] - sx, y, a[1] - sz]], [0, 1, 0]);
  }
  for (const { x, z, hx, hz, foot, top, kind } of stands) {
    kerb.beam([x - hx, (foot + top) / 2, z], [x + hx, (foot + top) / 2, z], hz * 2, top - foot);
    if (kind === "bed") bed.beam([x - hx + 0.14, (foot + top) / 2 + 0.02, z], [x + hx - 0.14, (foot + top) / 2 + 0.02, z], hz * 2 - 0.28, top - foot);
  }
  return { asphalt: asphalt.build(), marking: marking.build(), kerb: kerb.build(), bed: bed.build() };
}

function SiteGround({ site, profile }: { site: Site; profile: QualityProfile }) {
  const library = useMaterialLibrary(profile.surfaceDetail);
  const parts = useDisposables(() => {
    const layer = (name: RoadLayer) => roadMaterial(name, library);
    const shapes = buildGround(site);
    const soil = layer("kerb");
    soil.color.set("#5b7a45");
    return { ...shapes, asphaltMaterial: layer("asphalt"), markingMaterial: layer("marking"), kerbMaterial: layer("kerb"), soil };
  });
  return (
    <>
      <mesh geometry={parts.asphalt} material={parts.asphaltMaterial} receiveShadow />
      <mesh geometry={parts.marking} material={parts.markingMaterial} receiveShadow />
      <mesh geometry={parts.kerb} material={parts.kerbMaterial} receiveShadow />
      <mesh geometry={parts.bed} material={parts.soil} receiveShadow />
    </>
  );
}

/** From here on the cars of a site are too small to see. */
const CAR_REACH = { low: 90, medium: 150, high: 210 } as const;
/** Within this distance of the eye a car is drawn in full, so that its cabin holds up beside it; Low never does. */
const CAR_DETAIL = { low: 0, medium: 14, high: 40 } as const;

/** From here on nobody sees what is behind the glass. */
const ROOM_REACH = { low: 60, medium: 85, high: 110 } as const;

function SiteModels({ site, profile }: { site: Site; profile: QualityProfile }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[site.asset]));
  const group = useRef<Group>(null);
  const batches = useRef<ShowBatches | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { tier, shadows } = profile;
  useLayoutEffect(() => {
    const made = buildShow(scene, site.items, { castShadow: shadows });
    group.current?.add(...made.meshes);
    batches.current = made;
    invalidate();
    return () => {
      batches.current = null;
      made.dispose();
    };
  }, [scene, site, shadows, invalidate]);
  useFrame(({ camera }) => {
    const { position } = camera;
    showCars(batches.current, position, Math.hypot(position.x - site.lot.x, position.z - site.lot.z), { reach: CAR_REACH[tier], detail: CAR_DETAIL[tier] });
  });
  return <group ref={group} />;
}

function DealershipSite({ site, profile }: { site: Site; profile: QualityProfile }) {
  const [near, setNear] = useState(false);
  const [close, setClose] = useState(false);
  const wait = useRef(0);
  useFrame(({ camera }, delta) => {
    wait.current -= delta;
    if (wait.current > 0) return;
    wait.current = 0.4;
    const away = Math.hypot(camera.position.x - site.lot.x, camera.position.z - site.lot.z);
    // Kept a little longer than needed, so that walking along the edge does not load it again and again.
    setNear((before) => away < VIEW[profile.tier].building + (before ? 60 : 30));
    setClose((before) => away < ROOM_REACH[profile.tier] + (before ? 20 : 0));
  });
  if (!near) return null;
  return (
    <group name={site.lot.id}>
      <Suspense fallback={null}>
        <SiteGround key={profile.surfaceDetail} site={site} profile={profile} />
      </Suspense>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <SiteModels site={site} profile={profile} />
        </Suspense>
      </ErrorBoundary>
      {close && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <Showroom site={site} profile={profile} />
          </Suspense>
        </ErrorBoundary>
      )}
    </group>
  );
}

/** The car dealerships of the outer quarters. Nothing of them is loaded before the player comes near. */
export function Dealerships({ profile }: { profile: QualityProfile }) {
  return dealershipSites().map((site) => <DealershipSite key={site.lot.id} site={site} profile={profile} />);
}
