/**
 * Small vocabulary for writing an interior: a Plan collects floors, rooms, walls, furniture and people and writes the
 * layout file that Blender (company_interior.py) and the app (interiorPlan.ts) read. Metres in the building's own frame:
 * x east, z south (the street side), rot in degrees with 0 facing south and 90 facing east.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const round = (v) => Math.round(v * 1000) / 1000;
const data = new URL("../../src/features/company-interiors/data/", import.meta.url);

export class Plan {
  constructor(id, { floors, entrance, apron, seen, theme }) {
    const { z, width = 2.6, y } = entrance;
    Object.assign(this, {
      buildingId: id,
      floors,
      rooms: [],
      entrance: { z, width, leaf: 1.2, height: 2.86, outside: [0.6, entrance.outside ?? z + 3], inside: [0.3, entrance.inside ?? z - 4] },
      apron: apron ?? (y ? [{ rect: [-width, z - 0.1, width, z + 1.2], y }] : []),
      ...(seen && { seen }),
      theme,
      walls: [],
      doors: [],
      columns: [],
      platforms: [],
      labels: [],
      items: [],
      staff: [],
      interactions: [],
    });
    this.count = {};
  }

  floor(id) {
    const f = this.floors.find((x) => x.id === id);
    if (!f) throw new Error(`${this.buildingId}: no floor ${id}`);
    return f;
  }

  /** Sets the floor for what follows. */
  on(floor) {
    this.floor(floor);
    this.at = floor;
    return this;
  }

  room(id, rect, light = 1, finish) {
    this.rooms.push({ id, floor: this.at, rect, light, ...(finish && { finish }) });
    return this;
  }

  /** A wall with its doors: [position along the wall, access?, hinge?]. */
  wall(id, kind, from, to, ...doors) {
    this.walls.push({ id, floor: this.at, kind, from, to });
    doors.forEach(([at, access = "public", hinge = -1], i) => this.doors.push({ id: `${id}-door${i || ""}`, wall: id, at, hinge, access }));
    return this;
  }

  /** Walls of stairs and lift, through several storeys. */
  coreWall(id, kind, from, to, y) {
    this.walls.push({ id, core: true, kind, from, to, y: y.map(round) });
  }

  /**
   * Two flights per storey round a spine: up the west side northwards, back on the east side. (x0, z0) is the north-west
   * corner; 2.75 m wide. `steps` per half storey for each pair of floors.
   */
  stairs(x0, z0, flights, { run = 5.15, enclosed = true } = {}) {
    this.stairsOut = { x: [x0, x0 + 1.35, x0 + 2.75].map(round), z: [z0, z0 + 1.55, z0 + run].map(round), flights };
    const first = this.floor(flights[0].from);
    const last = this.floor(flights.at(-1).to);
    const south = round(z0 + run);
    const y = [first.y, last.ceiling];
    this.coreWall("stair-east", "timber", [round(x0 + 2.83), round(z0 - 0.03)], [round(x0 + 2.83), south], y);
    this.coreWall("stair-spine", "timber", [round(x0 + 1.35), round(z0 + 1.55)], [round(x0 + 1.35), south], [first.y, last.y + 1.04]);
    this.walls.push({ id: "under-stair", floor: first.id, kind: "timber", from: [round(x0 + 1.41), round(south - 0.04)], to: [round(x0 + 2.77), round(south - 0.04)] });
    if (enclosed) {
      this.coreWall("stair-west", "solid", [round(x0 - 0.1), round(z0 - 0.1)], [round(x0 - 0.1), south], y);
      this.coreWall("stair-north", "solid", [round(x0 - 0.15), round(z0 - 0.1)], [round(x0 + 2.88), round(z0 - 0.1)], y);
    }
    this.walls.push({ id: "stair-guard", floor: last.id, kind: "rail", from: [round(x0 - 0.05), south], to: [round(x0 + 1.3), south] });
    return this;
  }

  /** Lift with its doors to the south; (x, z) is the middle of the cab. `sides`: which walls the shaft needs of its own. */
  lift(x, z, { sides = ["east", "north"], speed } = {}) {
    const top = this.floors.at(-1).ceiling;
    const y = [this.floors[0].y, top];
    const [front, back] = [round(z + 1.02), round(z - 1.06)];
    this.liftOut = { id: "main-lift", center: [x, z], shaft: [1.9, 1.94], cab: [1.66, 1.6, 2.4], door: 1.04, frontZ: front, lobbyZ: round(z + 1.82), back, ...(speed && { speed }) };
    const west = round(x - 1.08);
    const east = round(x + 1.06);
    if (sides.includes("west")) this.coreWall("shaft-west", "solid", [west, back], [west, round(front + 0.05)], y);
    if (sides.includes("east")) this.coreWall("shaft-east", "solid", [east, back], [east, round(front + 0.05)], y);
    if (sides.includes("north")) this.coreWall("shaft-north", "solid", [round(west - 0.05), round(back - 0.05)], [round(east + 0.05), round(back - 0.05)], y);
    return this;
  }

  id(piece) {
    this.count[piece] = (this.count[piece] ?? 0) + 1;
    return `${piece}-${this.count[piece]}`;
  }

  put(piece, x, z, rot = 0, y) {
    this.items.push({ id: this.id(piece), piece, floor: this.at, at: [round(x), round(z)], ...(rot && { rot: round(rot) }), ...(y !== undefined && { y: round(y) }) });
    return this;
  }

  /** Pieces placed relative to a point that is turned as a whole: [piece, right, forward, rot?, y?]. */
  group(x, z, rot, pieces) {
    const a = (rot * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (const [piece, u, v, r = 0, y] of pieces) this.put(piece, x + u * c + v * s, z - u * s + v * c, (((r + rot) % 360) + 360) % 360, y);
    return this;
  }

  /** The same piece several times along a line. */
  row(piece, n, [x, z], [dx, dz], rot = 0, y) {
    for (let i = 0; i < n; i += 1) this.put(piece, x + dx * i, z + dz * i, rot, y);
    return this;
  }

  /** Something hung under the ceiling. */
  hang(piece, x, z, rot = 0, drop = 0) {
    return this.put(piece, x, z, rot, this.floor(this.at).ceiling - this.floor(this.at).y - drop);
  }

  /** Desks back to back with chairs and a light above; `n` pairs along the row. */
  pod(x, z, n, rot = 90) {
    const parts = [];
    for (let i = 0; i < n; i += 1) {
      const u = (i - (n - 1) / 2) * 1.62;
      parts.push(["workstation", u, 0.41], ["workstation", u, -0.41, 180], ["task-chair", u + 0.03, 1.3, 180 + (i % 2 ? 14 : -10)], ["task-chair", u - 0.02, -1.3, i % 2 ? -12 : 6]);
    }
    this.group(x, z, rot, parts);
    const f = this.floor(this.at);
    if (n > 1) this.put("linear-pendant", x, z, (rot + 90) % 180, Math.min(f.ceiling - f.y, 3.5));
    return this;
  }

  /** A table with chairs on both long sides. */
  meeting(x, z, rot = 0, table = "meeting-table", n = 3, chair = "meeting-chair") {
    const [w, d] = table === "board-table" ? [3.6, 1.35] : table === "community-table" ? [2.8, 1] : [2.6, 1.2];
    const pitch = (w - 0.4) / n;
    const parts = [[table, 0, 0]];
    for (let i = 0; i < n; i += 1) {
      const u = (i - (n - 1) / 2) * pitch;
      parts.push([chair, u, d / 2 + 0.38, 180 + (i % 2 ? 6 : -4)], [chair, u, -d / 2 - 0.38, i % 2 ? -7 : 3]);
    }
    return this.group(x, z, rot, parts);
  }

  /** Sofa, table, armchairs and rug; the sofa's back is towards -forward. */
  lounge(x, z, rot = 0, { chairs = 2, plant = true } = {}) {
    const parts = [["rug", 0, 0.1], ["sofa", 0, -1.15], ["coffee-table", 0, 0]];
    if (chairs > 0) parts.push(["armchair", -0.62, 1.12, 172]);
    if (chairs > 1) parts.push(["armchair", 0.62, 1.12, 190]);
    if (plant) parts.push(["plant-tall", 1.5, -1.25, 40]);
    return this.group(x, z, rot, parts);
  }

  cafe(x, z, rot = 0) {
    return this.group(x, z, rot, [["cafe-table", 0, 0], ["cafe-chair", -0.78, 0, 90], ["cafe-chair", 0.78, 0, -90]]);
  }

  column(x, z, size = 0.45, isRound = false) {
    this.columns.push({ floor: this.at, at: [x, z], size, ...(isRound && { round: true }) });
    return this;
  }

  platform(id, rect, height, finish) {
    this.platforms.push({ id, floor: this.at, rect: rect.map(round), height, finish });
    return this;
  }

  label(text, x, z, y, size, rot = 0, material) {
    this.labels.push({ text, floor: this.at, at: [round(x), round(z)], y, size, ...(rot && { rot }), ...(material && { material }) });
    return this;
  }

  person(id, role, x, z, rot, pose, model) {
    this.staff.push({ id, role, floor: this.at, at: [round(x), round(z)], rot, pose, model });
    return this;
  }

  /** Something E works on: where one stands and what one looks at. */
  use(id, kind, at, look, radius = 1.1, staff) {
    this.interactions.push({ id, kind, floor: this.at, at, radius, look, ...(staff && { staff }) });
    return this;
  }

  /** Writes data/<building>.layout.json. */
  write() {
    const { buildingId, floors, rooms, entrance, apron, seen, theme, stairsOut, liftOut, walls, doors, columns, platforms, labels, items, staff, interactions } = this;
    const layout = {
      $comment: `Written by scripts/interiors/layouts.mjs; do not edit by hand. ${buildingId}: metres, building frame, x east, z south, y up.`,
      buildingId, floors, rooms, entrance, apron, ...(seen && { seen }), ...(theme && { theme }), ...(stairsOut && { stairs: stairsOut }), ...(liftOut && { lift: liftOut }), walls, doors, columns, platforms, labels, items, staff, interactions,
    };
    const lines = Object.entries(layout).map(([key, value]) =>
      Array.isArray(value) && value.length > 0
        ? `  ${JSON.stringify(key)}: [\n${value.map((v) => `    ${JSON.stringify(v)}`).join(",\n")}\n  ]`
        : `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`,
    );
    writeFileSync(fileURLToPath(new URL(`${buildingId}.layout.json`, data)), `{\n${lines.join(",\n")}\n}\n`);
    console.log(buildingId, `${floors.length} floors, ${rooms.length} rooms, ${items.length} pieces, ${staff.length} staff, ${interactions.length} interactions`);
  }
}
