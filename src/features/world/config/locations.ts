export type Vec3 = readonly [number, number, number];

export type LocationId = "overview" | "tower" | "plaza";

export interface WorldLocation {
  id: LocationId;
  label: string;
  /** Short label for compact (mobile) navigation. */
  shortLabel: string;
  title: string;
  description: string;
  camera: { position: Vec3; target: Vec3 };
  facts: ReadonlyArray<{ label: string; value: string }>;
}

/**
 * Camera stops in the Developer City. World units are metres; the Developer
 * Tower stands at the origin with its base at y = 0.
 */
export const WORLD_LOCATIONS: Record<LocationId, WorldLocation> = {
  overview: {
    id: "overview",
    label: "City overview",
    shortLabel: "Overview",
    title: "Developer City",
    description:
      "The central district of CodeArena. Companies, labs and arenas will open around this plaza in later phases.",
    camera: { position: [74, 92, 128], target: [0, 16, 0] },
    facts: [
      { label: "District", value: "Central" },
      { label: "Status", value: "Foundation build" },
    ],
  },
  tower: {
    id: "tower",
    label: "Developer Tower",
    shortLabel: "Tower",
    title: "CodeArena Developer Tower",
    description:
      "Headquarters of the CodeArena network. In a later phase it becomes the hub for developer careers and rank progression.",
    camera: { position: [52, 24, 74], target: [0, 29, 0] },
    facts: [
      { label: "Height", value: "≈ 60 m" },
      { label: "Asset", value: "Blender → GLB" },
    ],
  },
  plaza: {
    id: "plaza",
    label: "Central Plaza",
    shortLabel: "Plaza",
    title: "Central Plaza",
    description:
      "The meeting point at the foot of the tower. Future events, competitions and team meetups start here.",
    camera: { position: [-34, 9, 30], target: [0, 3, 0] },
    facts: [
      { label: "Radius", value: "24 m" },
      { label: "Navigation", value: "Drag · scroll · WASD" },
    ],
  },
};

export const LOCATION_ORDER: readonly LocationId[] = ["overview", "tower", "plaza"];

/** Camera limits shared by the controls and the keyboard navigation. */
export const CAMERA_LIMITS = {
  minDistance: 10,
  maxDistance: 220,
  minPolarAngle: 0.15,
  maxPolarAngle: 1.42,
  /** Target may not leave this box (x/z half-extent, y range). */
  targetBounds: { halfExtent: 140, minY: 0, maxY: 60 },
} as const;
