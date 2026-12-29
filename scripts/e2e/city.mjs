// Places inside the companies' buildings, as the app itself computes them, so that a test can walk up to a colleague.
export async function colleagues(readSite, buildingId) {
  const { createSession } = await readSite("features/company-interiors/systems/interiorState.ts");
  const { plan, stations } = createSession(buildingId);
  return stations.filter((s) => s.kind === "staff").map((s) => {
    const floor = plan.layout.floors.find((f) => f.id === s.floorId);
    return { id: s.object.staff ?? s.object.id, name: s.object.label ?? null, floor: s.floorId, x: s.point[0], y: floor.y, z: s.point[1] };
  });
}
