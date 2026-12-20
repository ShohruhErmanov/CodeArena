import { Suspense, useMemo } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ExternalProps } from "@/three/external/ExternalProps";
import type { PropTransform } from "@/three/external/propMatrices";
import { externalAssetUrl } from "@/three/loaders/externalAssets";
import type { DistrictId } from "../config/districts";
import { drawablePlacements } from "../config/externalPlacements";
import type { QualityProfile } from "../config/quality";
import { useDistrictStore } from "../store/districtStore";

interface Group {
  key: string;
  url: string;
  district: DistrictId;
  transforms: PropTransform[];
}

/**
 * One group per model and district, so each streams with its district and its placements share one set of instances.
 * Low and Medium draw a model's lite copy when it has one (like the avatar's -lite file); High draws the full file.
 */
function groups(variant: "full" | "lite"): Group[] {
  const byKey = new Map<string, Group>();
  for (const p of drawablePlacements()) {
    const key = `${p.district}:${p.model.id}`;
    const group = byKey.get(key) ?? { key, url: externalAssetUrl(p.model, undefined, variant), district: p.district, transforms: [] };
    group.transforms.push({ x: p.x, y: p.y ?? 0, z: p.z, yaw: p.yaw ?? 0, scale: p.scale ?? 1 });
    byKey.set(key, group);
  }
  return [...byKey.values()];
}

function DistrictGroup({ group, castShadow }: { group: Group; castShadow: boolean }) {
  const loaded = useDistrictStore((s) => s.loaded.has(group.district));
  if (!loaded) return null;
  // A missing or broken file drops only its own placements; the city keeps working.
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <ExternalProps url={group.url} transforms={group.transforms} castShadow={castShadow} />
      </Suspense>
    </ErrorBoundary>
  );
}

/** Third-party models placed by src/features/world/config/external-placements.json. Renders nothing while it is empty. */
export function ExternalPlacements({ profile }: { profile: QualityProfile }) {
  const variant = profile.tier === "high" ? "full" : "lite";
  const all = useMemo(() => groups(variant), [variant]);
  if (all.length === 0) return null;
  return (
    <group name="external-placements">
      {all.map((g) => (
        <DistrictGroup key={g.url} group={g} castShadow={profile.shadows && profile.tier === "high"} />
      ))}
    </group>
  );
}
