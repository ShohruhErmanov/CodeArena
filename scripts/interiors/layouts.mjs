/**
 * Writes the interior layouts of the city's buildings: node scripts/interiors/layouts.mjs [building-id ...]
 * Company Headquarters keeps its hand-written file. The design behind each plan: docs/3d/CITY_ARCHITECTURAL_DESIGN.md.
 * Checked by src/features/company-interiors/layouts.test.ts: every room, object and floor must be reachable on foot.
 */
import { Plan } from "./plan.mjs";

const CARPET = "CA_Carpet";
const OAK = "CA_Oak";
const CONCRETE = "CA_Concrete";
const TERRAZZO = "CA_Terrazzo";
const GLASS = { north: "glass", south: "glass", west: "glass", east: "glass" };
const WINGS = { north: "windows", south: "glass", west: "windows", east: "windows" };

/** Learning Academy: a library one walks into, a computer lab and a lecture hall; classrooms and teachers above. */
function learningAcademy() {
  const p = new Plan("learning-academy", {
    theme: { rooms: { CA_Carpet: "CA_CarpetIndigo" }, furniture: { CA_CanvasTeal: "CA_Banner" } },
    floors: [
      { id: "campus", level: 1, y: 0.14, ceiling: 4.5, rect: [-10.2, -7.2, 10.1, 7.2], facade: { north: "windows", south: "glass", west: "windows", east: "glass" }, finish: TERRAZZO },
      { id: "classrooms", level: 2, y: 5.76, ceiling: 9.36, rect: [-9.9, -6.9, 9.9, 6.9], facade: GLASS, finish: OAK },
    ],
    entrance: { z: 7.4, y: 0.12 },
  });
  p.stairs(-9.7, -6.75, [{ from: "campus", to: "classrooms", steps: 16 }]).lift(-5.79, -5.72);

  p.on("campus")
    .room("computer-lab", [-10.2, -0.1, -3.6, 7.2], 1, CARPET)
    .room("lift-lobby", [-10.2, -7.2, -4.2, -0.1], 0.9)
    .room("lecture-hall", [-4.2, -7.2, 3.6, -1.8], 0.85, CARPET)
    .room("library", [3.6, -7.2, 10.1, 7.2], 1, OAK)
    .room("reception", [-3.6, -1.8, 3.6, 7.2], 1)
    .wall("lab-north", "glass", [-10.2, -0.1], [-3.6, -0.1])
    .wall("lab-east", "glass", [-3.6, -0.1], [-3.6, 7.2], [1.1, "public", 1])
    .wall("hall-west", "solid", [-4.2, -7.2], [-4.2, -1.8])
    .wall("hall-south", "timber", [-4.2, -1.8], [3.6, -1.8], [2.8])
    .wall("hall-east", "solid", [3.6, -7.2], [3.6, -1.8])
    // Behind the two screens the row of windows is closed.
    .wall("hall-north", "solid", [-4.2, -7.14], [3.6, -7.14])
    .wall("lab-west", "solid", [-10.14, 1.6], [-10.14, 5.4])
    // Reception
    .put("reception-desk", 0, 0.7).put("task-chair", -0.7, -0.35, 12).put("entrance-mat", 0, 5.9)
    .hang("ceiling-slats", 0, 1.2).hang("pendant", -1, 0.85).hang("pendant", 0, 0.85).hang("pendant", 1, 0.85)
    .put("info-kiosk", -2.6, 4.2, 90).put("notice-board", -1.6, -1.73, 0, 1.6).put("plant-tall", 2.9, 6.5).put("plant-tall", -2.95, 6.5, 80)
    .put("bench", 2.95, 3.4, -90).put("bench", -2.95, 2.3, 90)
    .label("LEARNING ACADEMY", -0.6, -1.73, 3.1, 0.3)
    // Computer lab: three rows towards the screen on the west wall
    .put("projection-wall", -10.08, 3.5, 90, 2.1).put("lectern", -9.1, 6.2, 90);
  for (const x of [-7.4, -5.9, -4.5]) for (const z of [2.4, 4.1, 5.8]) if (!(x === -4.5 && z === 2.4)) p.group(x, z, 90, [["class-desk", 0, -0.35], ["task-chair", 0, 0.36, 180]]);
  p.hang("linear-pendant", -7.4, 4, 0, 0.6).hang("linear-pendant", -5.4, 4, 0, 0.6).put("server-rack", -9.7, 0.55, 0).put("whiteboard", -7, 0.35)
    .label("COMPUTER LAB", -3.53, 3.6, 2.9, 0.18, 90)
    // Lecture hall
    .put("projection-wall", -0.8, -7.08, 0, 2.2).platform("podium", [-3.9, -7.08, 1.9, -5.7], 0.2, OAK).put("lectern", -3.1, -6.3, 0, 0.2);
  for (const z of [-4.5, -3.6, -2.7]) p.put("seat-row", -2.7, z, 180).put("seat-row", -0.2, z, 180);
  p.hang("ceiling-slats", -1.7, -4.2).put("acoustic-panel", 3.53, -4.6, -90, 1.7).put("acoustic-panel", -4.13, -4.6, 90, 1.7)
    .label("LECTURE HALL", 1.4, -1.73, 2.75, 0.16)
    // Library: shelves along the north wall, two aisles, reading places at the glass
    .row("bookshelf", 5, [4.4, -7], [1.22, 0]).row("bookshelf", 3, [3.8, -4.9], [0, 1.22], 90);
  for (const z of [-4.3, -2.3]) p.row("bookshelf", 3, [6.0, z - 0.18], [1.22, 0], 180).row("bookshelf", 3, [6.0, z + 0.18], [1.22, 0], 0);
  p.meeting(6.9, 0.6, 0, "community-table", 3, "cafe-chair").group(6.7, 5.0, 180, [["rug", 0, 0]]).put("armchair", 5.6, 5.3, 140).put("armchair", 7.8, 5.4, 210).put("coffee-table", 6.7, 5.0, 0)
    .put("sofa", 9.5, 3.4, -90).put("plant-tall", 9.6, 6.6).put("planter-box", 4.1, 3.4, 90).hang("linear-pendant", 6.9, 0.6, 90, 0.4)
    .hang("pendant", 6.7, 5, 0).label("LIBRARY", 5.9, -7.13, 2.6, 0.2)
    .person("librarian", "librarian", 4.9, -1.4, 100, "stand", "Woman_Dress").person("receptionist", "receptionist", 0.55, -0.35, 0, "stand", "Woman_Casual")
    .use("reception", "reception", [0, 1.95], [0.55, -0.35], 1.5, "receptionist").use("directory", "directory", [-1.8, 4.2], [-2.6, 4.2])
    .use("lab-computer", "computer", [-5.0, 1.0], [-5.9, 2.4], 1.4).use("bookshelf", "bookshelf", [6.4, -5.9], [6.4, -7], 1.2)
    .use("talk-librarian", "staff", [5.6, -1.5], [4.9, -1.4], 1, "librarian");

  p.on("classrooms")
    .room("classroom", [2.2, -6.9, 9.9, -0.9], 1, CARPET)
    .room("workshop", [2.2, 1.2, 9.9, 6.9], 1)
    .room("instructors", [-9.9, 1.2, -4.6, 6.9], 0.95, CARPET)
    .room("lift-lobby", [-9.9, -6.9, -4.7, 1.2], 0.9)
    .room("study-lounge", [-4.7, -6.9, 9.9, 6.9], 1)
    .wall("class-west", "timber", [2.2, -6.9], [2.2, -0.9]).wall("class-south", "glass", [2.2, -0.9], [9.9, -0.9], [3.1])
    .wall("shop-west", "timber", [2.2, 1.2], [2.2, 6.9]).wall("shop-north", "glass", [2.2, 1.2], [9.9, 1.2], [3.1])
    .wall("teachers-north", "glass", [-9.9, 1.2], [-4.6, 1.2], [-5.5, "public", 1]).wall("teachers-east", "timber", [-4.6, 1.2], [-4.6, 6.9])
    .put("projection-wall", 6.1, -6.83, 0, 1.95).put("lectern", 9.0, -5.9);
  for (const x of [4.0, 6.0, 8.0]) for (const z of [-4.6, -3.2, -1.9]) p.group(x, z, 0, [["class-desk", 0, -0.3], ["meeting-chair", -0.35, 0.33, 180], ["meeting-chair", 0.35, 0.33, 180]]);
  p.hang("linear-pendant", 5, -3.4, 0).hang("linear-pendant", 7.4, -3.4, 0).label("CLASSROOM", 5, -0.83, 2.7, 0.16)
    .meeting(4.5, 4.2, 90, "community-table", 3, "stool").meeting(7.8, 4.2, 90, "community-table", 3, "stool").put("whiteboard", 9.45, 6.1, -70).put("tool-wall", 2.27, 3.4, 90, 1.5)
    .hang("linear-pendant", 4.5, 4.2, 0).hang("linear-pendant", 7.8, 4.2, 0).put("lab-bench", 6.4, 6.5, 180).put("robot-arm", 9.3, 1.9, 200).put("printer-3d", 6.0, 6.5, 180, 0.95)
    .label("WORKSHOP", 5, 1.13, 2.7, 0.16, 180)
    .group(-7.9, 5.6, 180, [["workstation", 0, 0], ["task-chair", 0, 0.9, 180]]).group(-7.9, 3.1, 0, [["workstation", 0, 0], ["task-chair", 0, 0.9, 180]])
    .put("credenza", -5.0, 5.2, -90).put("bookshelf", -9.6, 4.4, 90).put("plant-tall", -5.1, 6.4)
    .put("study-booth", -3.7, -5.9).put("study-booth", -1.4, -5.9).put("study-booth", 0.9, -5.9).lounge(-1.2, 4.3, 180).put("phone-booth", -3.9, 2.6, 90)
    .put("planter-box", 1.7, 4.2, 90).put("vending", 1.75, -3.6, -90).put("kitchenette", -1.4, -2.6, 0).put("coffee-machine", -2.1, -2.56, 0, 0.92).cafe(0.7, -1.6, 90)
    .hang("linear-pendant", -1.2, 0.3, 90).put("notice-board", 2.13, 2.4, -90, 1.6)
    .person("instructor-1", "instructor", 7.2, -5.9, 0, "stand", "Man_Business").person("instructor-2", "instructor", -7.9, 4.0, 180, "sit", "Woman_Suit")
    .use("class-computer", "computer", [5.0, -2.5], [6, -3.4], 1.2).use("skills", "skills", [1.45, 2.4], [2.13, 2.4], 0.9)
    .use("coffee", "coffee", [-2.1, -1.75], [-2.1, -2.6], 0.9).use("talk-instructor", "staff", [7.2, -5.15], [7.2, -5.9], 0.9, "instructor-1")
    .use("mentor-desk", "career", [-6.8, 4.5], [-7.9, 4.0], 1, "instructor-2");
  p.write();
}

/** Innovation Hub: pitch stage and incubator round an atrium, a prototype loft, a research studio at the top. */
function innovationHub() {
  const p = new Plan("innovation-hub", {
    theme: { rooms: { CA_Walnut: "CA_Oak", CA_Carpet: "CA_CarpetGraphite" }, furniture: { CA_Walnut: "CA_Oak", CA_CanvasTeal: "CA_CanvasWarm", CA_Fabric: "CA_Canvas" } },
    floors: [
      { id: "forum", level: 1, y: 0.1, ceiling: 5.1, rect: [-9.4, -6.3, 9.4, 6.4], facade: { north: "windows", south: "glass", west: "glass", east: "windows" }, finish: CONCRETE },
      { id: "prototype", level: 2, y: 6.1, ceiling: 10.3, rect: [-6.4, -6.4, 9.4, 4.4], voids: [[-5.4, 0.4, 1.6, 3.2]], facade: GLASS, finish: OAK },
      { id: "research", level: 3, y: 12.1, ceiling: 15.7, rect: [-2.4, -6.4, 9.4, 2.4], facade: GLASS, finish: CARPET },
    ],
    entrance: { z: 6.6 },
  });
  p.stairs(4.35, -6.25, [{ from: "forum", to: "prototype", steps: 18 }, { from: "prototype", to: "research", steps: 18 }], { run: 6 }).lift(8.26, -5.22);

  p.on("forum")
    .room("pitch-stage", [-9.4, -6.3, -2.2, 0], 0.95, OAK).room("incubator", [-2.2, -6.3, 4.3, -1.2], 1, CARPET).room("lift-lobby", [4.3, -6.3, 9.4, 0.3], 0.9)
    .room("cafe", [3.4, 0.3, 9.4, 6.4], 1, OAK).room("showcase", [-9.4, 0, -2.6, 6.4], 1).room("reception", [-2.6, -1.2, 3.4, 6.4], 1)
    .wall("logo-wall", "timber", [-1.9, -1.2], [2.6, -1.2])
    .put("reception-desk", 0.3, 0.8).put("task-chair", -0.5, -0.25, 12).put("entrance-mat", 0, 5.2).label("INNOVATION HUB", 0.35, -1.13, 2.5, 0.3)
    .put("info-kiosk", 2.5, 3.9, -90).put("planter-box", 3.1, 2.0, 90)
    .platform("stage", [-8.8, -6.2, -3.0, -4.5], 0.3, OAK).put("projection-wall", -5.9, -6.17, 0, 2.7).put("lectern", -8.0, -5.2, 0, 0.3)
    .put("seat-row", -7.3, -2.7, 180).put("seat-row", -4.7, -2.7, 180).put("seat-row", -7.3, -1.7, 180).put("seat-row", -4.7, -1.7, 180)
    .wall("stage-wall", "solid", [-7.8, -6.24], [-4.0, -6.24]).hang("light-truss", -5.9, -4.0, 0, 0.1).label("PITCH STAGE", -5.9, -6.17, 4.1, 0.22)
    .pod(0.9, -3.8, 2).put("whiteboard", 3.2, -2.1, -40).put("plant-tall", -1.7, -5.8)
    .put("kitchenette", 9.03, 2.6, -90).put("coffee-machine", 9.0, 3.3, -90, 0.92).cafe(5.0, 2.2).cafe(5.0, 4.3).cafe(7.2, 5.4).cafe(7.2, 3.2)
    .hang("pendant", 5, 2.2).hang("pendant", 5, 4.3).hang("pendant", 7.2, 5.4).hang("pendant", 7.2, 3.2)
    .put("plinth", -8.4, 1.6).put("plinth", -6.4, 1.6).put("plinth", -4.4, 1.6).put("robot-arm", -8.4, 4.0, 90).put("beanbag", -6.6, 4.4, 30).put("beanbag", -5.4, 5.1, 200).put("beanbag", -5.5, 3.8, 120)
    .put("tree-indoor", -3.6, 3.4).put("plant-tall", -8.9, 6.0).column(-2.2, 0.1, 0.4).column(-6.0, 6.0, 0.4)
    .person("receptionist", "receptionist", 0.85, -0.25, 0, "stand", "Woman_Street").person("founder", "researcher", -5.0, -3.85, 0, "stand", "Man_Hoodie").person("developer-1", "developer", 2.2, -4.58, -90, "sit", "Woman_Backpacker")
    .use("reception", "reception", [0.3, 2.05], [0.85, -0.25], 1.5, "receptionist").use("directory", "directory", [1.7, 3.9], [2.5, 3.9]).use("coffee", "coffee", [8.2, 3.3], [9, 3.3], 0.9)
    .use("pitch-stage", "stage", [-6.6, -3.7], [-5.9, -6.2], 1.1).use("showcase", "exhibit", [-6.4, 2.5], [-6.4, 1.6], 1.2).use("incubator-desk", "computer", [2.6, -2.2], [1.3, -3], 1.1);

  p.on("prototype")
    .room("prototype-lab", [-6.4, -6.4, 4.2, -1.4], 1, CONCRETE).room("lift-lobby", [4.2, -6.4, 9.4, 0], 0.9).room("collab-loft", [-6.4, -1.4, 9.4, 4.4], 1)
    .wall("proto-south", "glass", [-6.4, -1.4], [4.2, -1.4], [3.3])
    .wall("void-n", "rail", [-5.4, 0.4], [1.6, 0.4]).wall("void-s", "rail", [-5.4, 3.2], [1.6, 3.2]).wall("void-w", "rail", [-5.4, 0.4], [-5.4, 3.2]).wall("void-e", "rail", [1.6, 0.4], [1.6, 3.2])
    .put("lab-bench", -4.6, -5.95).put("lab-bench", -2.2, -5.95).put("printer-3d", -5.1, -5.95, 0, 0.95).put("printer-3d", -4.2, -5.95, 0, 0.95).put("tool-wall", -3.4, -6.33, 0, 2.0)
    .put("robot-arm", 0.6, -5.4, 0).put("robot-arm", 2.4, -5.4, 0).meeting(-3.4, -3.3, 0, "community-table", 3, "stool").put("vr-stand", 0.6, -2.7).put("printer", 3.8, -4.3, -90, 0.74).put("credenza", 3.85, -4.3, -90)
    .hang("linear-pendant", -3.4, -3.4, 90, 0.4).hang("linear-pendant", 1.4, -3.6, 0, 0.4).label("PROTOTYPE LAB", -1.5, -1.33, 2.75, 0.2)
    .meeting(4.9, 2.2, 90, "community-table", 3, "stool").put("whiteboard", 7.0, 3.6, 180).put("beanbag", 7.1, 2.0, 100).put("beanbag", 8.6, 2.4, 260).put("coffee-table", 8.0, 2.2, 90).put("plant-tall", 9.0, 4.0).put("bookshelf", 9.15, 0.6, -90)
    .put("phone-booth", -5.75, -0.6, 0).hang("linear-pendant", 4.9, 2.2, 0, 0.4)
    .person("engineer", "engineer", 1.5, -4.4, 180, "stand", "Man_Worker").person("team-lead", "teamLead", 6.5, 2.8, 30, "stand", "Woman_Casual")
    .use("workbench", "projects", [-2.2, -5.05], [-2.2, -5.95], 1).use("idea-board", "roadmap", [7.0, 2.9], [7, 3.6], 0.9).use("talk-engineer", "staff", [1.5, -3.6], [1.5, -4.4], 0.9, "engineer").use("talk-lead", "staff", [6.1, 1.9], [6.5, 2.8], 0.9, "team-lead");

  p.on("research")
    .room("meeting-room", [-2.4, -6.4, 4.2, -2.1], 0.95).room("lift-lobby", [4.2, -6.4, 9.4, 0], 0.9).room("research-studio", [-2.4, -2.1, 9.4, 2.4], 1, OAK)
    .wall("meet-south", "glass", [-2.4, -2.1], [4.2, -2.1], [3.3])
    .meeting(0.7, -4.4).put("wall-display", 0.7, -6.33, 0, 1.6).put("whiteboard", -1.9, -5.5, 60).put("plant-tall", 3.7, -5.9).hang("linear-pendant", 0.7, -4.4, 90)
    .pod(0.2, 0.4, 2, 0).put("globe-table", 5.0, 1.0).put("vr-stand", 6.3, 1.7).put("bookshelf", 9.15, 0.9, -90).put("sofa", 8.2, 1.95, 180).put("plant-tall", -2.0, 2.0)
    .person("researcher", "researcher", 5.9, 0.4, 240, "stand", "Woman_Suit").person("developer-2", "developer", 1.0, 1.7, 180, "sit", "Man_Casual")
    .use("research-display", "projects", [0.7, -5.75], [0.7, -6.3], 0.9).use("globe", "view", [4.2, 1.4], [5, 1], 1.1).use("talk-researcher", "staff", [6.4, -0.3], [5.9, 0.4], 0.9, "researcher").use("research-books", "bookshelf", [8.4, 0.9], [9.1, 0.9], 0.9)
    .use("talk-developer", "staff", [2.0, 1.7], [1.0, 1.7], 0.95, "developer-2");
  p.on("forum").person("recruiter", "recruiter", -1.8, 3.0, 45, "stand", "Woman_Dress").use("talk-recruiter", "staff", [-1.2, 3.8], [-1.8, 3.0], 1, "recruiter");
  p.write();
}

/** Cloud Data Center: security line, operations centre and server hall; power, cooling and network above. */
function cloudDataCenter() {
  const p = new Plan("cloud-data-center", {
    theme: { rooms: { CA_Oak: "CA_Metal", CA_Walnut: "CA_Ink", CA_Carpet: "CA_CarpetGraphite" }, furniture: { CA_Oak: "CA_Plastic", CA_Walnut: "CA_Wall", CA_CanvasTeal: "CA_Banner", CA_CanvasWarm: "CA_Fabric" } },
    floors: [
      { id: "operations", level: 1, y: 0.1, ceiling: 4.3, rect: [-7, -11.2, 7, 11.3], facade: { south: "glass" }, finish: CONCRETE },
      { id: "infrastructure", level: 2, y: 4.9, ceiling: 8.5, rect: [-7, -11.2, 7, 11.2], finish: CONCRETE },
    ],
    entrance: { z: 11.6 },
  });
  p.stairs(-6.75, -0.2, [{ from: "operations", to: "infrastructure", steps: 14 }]).lift(-2.84, 0.83);
  for (const floor of ["operations", "infrastructure"]) {
    p.on(floor).wall(`${floor}-west`, "solid", [-6.98, -11.2], [-6.98, 11.2]).wall(`${floor}-east`, "solid", [6.98, -11.2], [6.98, 11.2]).wall(`${floor}-north`, "solid", [-7, -11.18], [7, -11.18]);
  }
  p.wall("front-lining", "solid", [-7, 11.18], [7, 11.18]);

  p.on("operations")
    .room("noc", [-0.6, -0.6, 7, 6.6], 0.75, CARPET).room("server-hall", [-7, -11.2, 7, -0.6], 0.7).room("lift-lobby", [-7, -0.6, -0.6, 6.4], 0.9).room("security", [-7, 6.4, 7, 11.3], 1, TERRAZZO)
    .wall("noc-south", "glass", [-0.6, 6.6], [7, 6.6]).wall("noc-west", "glass", [-0.6, -0.6], [-0.6, 6.6], [5.5]).wall("hall-south", "solid", [-7, -0.6], [7, -0.6], [-1.2])
    .put("reception-desk", 2.6, 7.9).put("task-chair", 1.8, 7.0, 12).put("entrance-mat", 0, 10.2).label("CLOUD DATA CENTER", 2.6, 6.66, 3.0, 0.28)
    .row("turnstile", 3, [-5.6, 6.9], [1.35, 0]).put("info-kiosk", -5.9, 9.6, 90).put("sofa", 6.4, 9.4, -90).put("plant-tall", 6.4, 10.7).put("plant-tall", -6.4, 10.7).put("coffee-table", 5.2, 9.4, 90)
    .put("server-rack", -6.4, 8.1, 90).put("wall-display", -6.92, 7.2, 90, 1.7)
    // Operations centre
    .put("video-wall", 3.2, -0.53, 0, 2.3).row("ops-console", 3, [1.4, 2.2], [1.7, 0]).row("task-chair", 3, [1.4, 3.0], [1.7, 0], 180).row("ops-console", 3, [1.4, 4.4], [1.7, 0]).row("task-chair", 3, [1.4, 5.2], [1.7, 0], 172)
    .label("NETWORK OPERATIONS", 3.2, 6.53, 3.3, 0.18, 180).put("credenza", 6.7, 5.4, -90)
    // Server hall: two cold aisles, racks face to face
    .row("server-rack", 13, [-4.4, -9.9], [0.62, 0]).row("server-rack", 13, [-4.4, -7.3], [0.62, 0], 180).row("server-rack", 13, [-4.4, -5.9], [0.62, 0]).row("server-rack", 13, [-4.4, -3.3], [0.62, 0], 180)
    .put("cooling-unit", 6.5, -9.6, -90).put("cooling-unit", 6.5, -6.6, -90).put("cooling-unit", 6.5, -3.6, -90).put("ops-console", 1.6, -1.2, 180)
    .row("cable-tray", 3, [-3, -9.9], [3, 0], 0, 2.9).row("cable-tray", 3, [-3, -3.3], [3, 0], 0, 2.9).row("pipe-run", 3, [-3, -6.6], [3, 0], 0, 3.1).label("SERVER HALL", -3.6, -0.53, 2.75, 0.2)
    .person("receptionist", "receptionist", 3.15, 7.05, 0, "stand", "Man_Business").person("operator-1", "engineer", 1.4, 3.0, 180, "sit", "Woman_Casual").person("operator-2", "engineer", 4.8, 5.2, 180, "sit", "Man_Hoodie").person("engineer", "engineer", 2.6, -8.6, 180, "stand", "Man_Worker")
    .use("reception", "reception", [2.6, 9.15], [3.15, 7.05], 1.5, "receptionist").use("directory", "directory", [-5.1, 9.6], [-5.9, 9.6]).use("video-wall", "servers", [3.1, 0.9], [3.2, -0.5], 1.2)
    .use("server-racks", "servers", [0, -8.6], [0, -9.9], 1.2).use("talk-operator", "staff", [2.2, 3.7], [1.4, 3], 0.95, "operator-1").use("talk-engineer", "staff", [1.8, -8.6], [2.6, -8.6], 0.95, "engineer");

  p.on("infrastructure")
    .room("power-room", [-7, -11.2, 7, -6], 0.7).room("cooling-plant", [-7, -6, 7, -0.6], 0.75).room("network-room", [-0.6, -0.6, 7, 5.6], 0.85, CARPET).room("lift-lobby", [-7, -0.6, -0.6, 5.6], 0.9).room("engineering-office", [-7, 5.6, 7, 11.2], 1, CARPET)
    .wall("power-south", "solid", [-7, -6], [7, -6], [0]).wall("cooling-south", "solid", [-7, -0.6], [7, -0.6], [-1.2]).wall("network-west", "glass", [-0.6, -0.6], [-0.6, 5.6], [4.6]).wall("network-south", "glass", [-0.6, 5.6], [7, 5.6])
    .row("ups-cabinet", 7, [-6.0, -10.6], [0.84, 0]).row("ups-cabinet", 6, [2.0, -10.6], [0.84, 0]).row("ups-cabinet", 6, [-6.0, -7.4], [0.84, 0], 180).put("ops-console", 3.4, -6.5, 180).row("cable-tray", 4, [-4.5, -10.6], [3, 0], 0, 2.7).label("POWER", -3, -5.93, 2.7, 0.2)
    .put("pump-unit", -5.4, -4.6).put("pump-unit", -2.8, -4.6).put("pump-unit", 2.6, -4.6).put("pump-unit", 5.2, -4.6).put("cooling-unit", 6.5, -2.4, -90).row("pipe-run", 4, [-4.5, -4.7], [3, 0], 0, 2.8).label("COOLING PLANT", 3.2, -0.53, 2.7, 0.2)
    .row("server-rack", 7, [2.0, 0.4], [0.62, 0]).put("lab-bench", 3.6, 4.9, 180).put("task-chair", 3.6, 4.0, 10).put("whiteboard", 6.4, 3.4, -80).put("cable-tray", 3.9, 0.4, 0, 2.7).label("NETWORK", 3.2, 5.53, 2.7, 0.2, 180)
    .pod(-3.6, 8.7, 2, 0).meeting(4.0, 9.0, 0).put("wall-display", 6.92, 7.2, -90, 1.6).put("kitchenette", 0.4, 10.75, 180).put("coffee-machine", -0.3, 10.7, 180, 0.92).put("plant-tall", 6.4, 10.6).put("bookshelf", -6.7, 6.4, 90).hang("linear-pendant", 4, 9, 90)
    .person("engineer-2", "engineer", 3.6, 3.9, 0, "stand", "Woman_Backpacker").person("team-lead", "teamLead", -1.6, 6.5, 0, "stand", "Man_Casual").person("developer-1", "developer", -4.4, 10.0, 180, "sit", "Woman_Street")
    .use("ups", "servers", [0, -8.9], [0, -10.6], 1.3).use("network-racks", "servers", [3.2, 1.6], [3.2, 0.4], 1.1).use("office-computer", "computer", [-1.6, 9.8], [-2.8, 9.1], 1.1).use("coffee", "coffee", [-0.3, 9.95], [-0.3, 10.7], 0.9).use("talk-lead", "staff", [-1.0, 7.3], [-1.6, 6.5], 1.1, "team-lead");
  p.on("operations").person("recruiter", "recruiter", -3.4, 9.9, 80, "stand", "Woman_Suit").use("talk-recruiter", "staff", [-2.4, 10.0], [-3.4, 9.9], 1, "recruiter");
  p.write();
}

/** Open Source Lab: a winter garden three storeys high between two open wings. */
function openSourceLab() {
  const garden = [-3.1, 0.6, 3.1, 8.2];
  const p = new Plan("open-source-lab", {
    theme: { rooms: { CA_Wall: "CA_WallWarm", CA_Walnut: "CA_Bark", CA_Carpet: "CA_CarpetMoss" }, furniture: { CA_Walnut: "CA_Bark", CA_CanvasTeal: "CA_FabricMoss", CA_Fabric: "CA_FabricMoss" } },
    floors: [
      { id: "garden", level: 1, y: 0.1, ceiling: 4.4, half: 8.2, facade: WINGS, finish: CONCRETE },
      { id: "contributors", level: 2, y: 4.95, ceiling: 8.3, half: 8.2, voids: [garden], facade: WINGS, finish: OAK },
      { id: "maintainers", level: 3, y: 8.85, ceiling: 12.2, half: 8.2, voids: [garden], facade: WINGS, finish: OAK },
    ],
    entrance: { z: 8.5 },
  });
  p.stairs(-2.5, -8.0, [{ from: "garden", to: "contributors", steps: 14 }, { from: "contributors", to: "maintainers", steps: 11 }]).lift(1.41, -6.97);
  p.on("garden")
    .room("hardware-workshop", [-8.2, -8.2, -3.4, 8.2], 0.95).room("community-room", [3.4, -8.2, 8.2, 8.2], 1, OAK).room("lift-lobby", [-3.4, -8.2, 3.4, -2.6], 0.9).room("winter-garden", [-3.4, -2.6, 3.4, 8.2], 1, "CA_Paving")
    .wall("shop-glass", "glass", [-3.4, -2.6], [-3.4, 8.2], [0.6]).wall("shop-solid", "solid", [-3.4, -8.2], [-3.4, -2.6])
    .put("reception-desk", 0.2, -0.6).put("task-chair", -0.6, -1.6, 12).put("entrance-mat", 0, 7.0).put("tree-indoor", -2.4, 3.6).put("tree-indoor", 2.5, 5.2, 90).put("bench", -2.6, 5.4, 90).put("bench", 2.75, 2.9, -90).put("planter-box", 2.9, 0.7, 90).put("info-kiosk", -2.6, 1.7, 90)
    .label("OPEN SOURCE LAB", 0.2, 0.62, 5.0, 0.32)
    .put("lab-bench", -7.0, -7.75).put("lab-bench", -4.7, -7.75).put("tool-wall", -5.9, -8.13, 0, 2.0).put("printer-3d", -7.5, -7.75, 0, 0.95).put("printer-3d", -5.2, -7.75, 0, 0.95).put("lab-bench", -7.75, -4.2, 90).put("robot-arm", -7.4, -1.8, 90)
    .meeting(-5.7, -4.6, 90, "community-table", 3, "stool").meeting(-5.9, 3.4, 90, "community-table", 3, "stool").put("server-rack", -7.6, 6.6, 90).put("whiteboard", -5.6, 7.4, 180).hang("linear-pendant", -5.7, -4.6, 0, 0.4).hang("linear-pendant", -5.9, 3.4, 0, 0.4).label("HARDWARE WORKSHOP", -3.33, 3.6, 2.8, 0.17, 90)
    .put("kitchenette", 5.8, -7.8).put("coffee-machine", 5.1, -7.76, 0, 0.92).cafe(4.6, -5.2, 90).cafe(6.8, -5.2, 90).cafe(4.6, -3.0, 90).cafe(6.8, -3.0, 90).hang("pendant", 4.6, -5.2).hang("pendant", 6.8, -5.2).hang("pendant", 4.6, -3).hang("pendant", 6.8, -3)
    .lounge(6.2, 2.3, 0).put("seat-row", 5.9, 5.0, 0).put("seat-row", 5.9, 5.9, 0).put("projection-wall", 5.9, 8.0, 180, 2.0).put("notice-board", 8.05, -0.6, -90, 1.6)
    .column(3.4, -0.4, 0.4).column(3.4, 3.8, 0.4).column(3.4, 7.8, 0.4)
    .person("receptionist", "host", 0.75, -1.6, 0, "stand", "Woman_Casual").person("engineer", "engineer", -6.9, -6.7, 180, "stand", "Man_Worker")
    .use("reception", "reception", [0.2, 0.65], [0.75, -1.6], 1.5, "receptionist").use("directory", "directory", [-1.8, 1.7], [-2.6, 1.7]).use("coffee", "coffee", [5.1, -7.0], [5.1, -7.8], 0.9).use("issue-board", "roadmap", [7.3, -0.6], [8.05, -0.6], 0.9).use("talk-engineer", "staff", [-6.9, -5.9], [-6.9, -6.7], 0.95, "engineer");

  for (const floor of ["contributors", "maintainers"]) {
    p.on(floor).wall(`${floor}-rail-n`, "rail", [-3.1, 0.6], [3.1, 0.6]).wall(`${floor}-rail-w`, "rail", [-3.1, 0.6], [-3.1, 8.2]).wall(`${floor}-rail-e`, "rail", [3.1, 0.6], [3.1, 8.2]);
  }
  p.on("contributors")
    .room("review-room", [3.6, 1.6, 8.2, 8.2], 1, CARPET).room("library", [3.6, -8.2, 8.2, 1.6], 1).room("lift-lobby", [-3.4, -8.2, 3.6, -2.6], 0.9).room("open-workspace", [-8.2, -8.2, 3.6, 8.2], 1)
    .wall("review-north", "timber", [4.6, 1.6], [8.2, 1.6]).wall("review-west", "glass", [4.6, 1.6], [4.6, 8.2], [2.6])
    .pod(-5.7, -5.4, 2).pod(-5.7, 0.2, 2).pod(-5.7, 5.4, 2).put("whiteboard", -7.7, -2.6, 90).put("planter-box", -3.9, 2.8, 90).put("plant-tall", -3.8, -2.2)
    .meeting(6.4, 5.2, 90).put("wall-display", 6.4, 1.67, 0, 1.6).hang("linear-pendant", 6.4, 5.2, 0).label("CODE REVIEW", 4.53, 5.4, 2.7, 0.17, -90)
    .row("bookshelf", 3, [5.2, -8.0], [1.22, 0]).put("bookshelf", 3.8, -5.6, 90).put("bookshelf", 3.8, -4.4, 90).lounge(6.2, -4.3, 0).put("study-booth", 6.9, 0.6, 180).put("printer", 0.0, -2.0, 0, 0.74).put("credenza", 0.1, -2.0)
    .person("developer-1", "developer", -4.4, -6.2, -90, "sit", "Man_Hoodie").person("developer-2", "developer", -7.0, 6.2, 90, "sit", "Woman_Street").person("maintainer", "maintainer", 5.3, 3.4, 60, "stand", "Man_Backpacker")
    .use("open-desk", "computer", [-4.2, -3.9], [-5.3, -4.6], 1.1).use("review-display", "projects", [6.4, 2.6], [6.4, 1.7], 1).use("bookshelf", "bookshelf", [6.4, -7.1], [6.4, -8], 1.1).use("talk-maintainer", "staff", [5.6, 2.7], [5.3, 3.4], 0.95, "maintainer").use("talk-developer", "staff", [-3.6, -5.6], [-4.4, -6.2], 1, "developer-1");
  p.on("maintainers")
    .room("maintainers-office", [4.6, -2.0, 8.2, 8.2], 1, CARPET).room("research-lab", [-8.2, -8.2, -4.1, 1.4], 1, CONCRETE).room("lift-lobby", [-3.6, -8.2, 3.6, -2.6], 0.9).room("quiet-gallery", [-8.2, -8.2, 8.2, 8.2], 1)
    .wall("office-west", "glass", [4.6, -2], [4.6, 8.2], [-1.2]).wall("office-north", "timber", [4.6, -2], [8.2, -2]).wall("research-east", "glass", [-4.1, -8.2], [-4.1, 1.4], [0.6]).wall("research-south", "timber", [-8.2, 1.4], [-4.1, 1.4])
    .pod(6.5, 4.6, 2).put("whiteboard", 7.0, -1.4, 0).put("bookshelf", 7.9, 1.2, -90).put("plant-tall", 5.2, 7.7)
    .put("lab-bench", -6.0, -7.75).put("lab-bench", -7.75, -5.0, 90).put("globe-table", -5.8, -3.6).put("vr-stand", -7.4, -1.2).put("wall-display", -6, 1.33, 180, 1.6).put("server-rack", -4.6, -7.6).label("RESEARCH LAB", -4.03, -3.4, 2.7, 0.17, 90)
    .lounge(-5.9, 5.2, 90).put("bookshelf", -5.0, 1.67).put("bookshelf", -6.42, 1.67).put("study-booth", 6.0, -7.1).put("study-booth", 6.0, -4.2, 180).put("phone-booth", 3.95, -5.6, -90)
    .person("researcher", "researcher", -6.0, -6.7, 180, "stand", "Woman_Suit").person("maintainer-2", "maintainer", 7.8, 3.8, -90, "sit", "Woman_Backpacker")
    .use("garden-view", "view", [0, -0.1], [0, 3], 1.4).use("research-globe", "exhibit", [-4.9, -3.0], [-5.8, -3.6], 1.1).use("maintainer-desk", "career", [6.9, 2.7], [7.8, 3.8], 1.2, "maintainer-2").use("talk-researcher", "staff", [-6.0, -5.9], [-6, -6.7], 0.9, "researcher").use("reading", "bookshelf", [-5.8, 2.7], [-5.8, 1.7], 1);
  p.write();
}

/** Coding Arena: a round hall, the stage in the middle under the big screen, team rooms at its sides, a gallery above. */
function codingArena() {
  const p = new Plan("coding-arena", {
    theme: { rooms: { CA_Wall: "CA_WallNight", CA_Oak: "CA_Paint", CA_Walnut: "CA_Ink", CA_Carpet: "CA_CarpetIndigo" }, furniture: { CA_Walnut: "CA_Plastic", CA_Oak: "CA_Paint", CA_CanvasTeal: "CA_FabricPlum", CA_CanvasWarm: "CA_FabricPlum", CA_AccentEmerald: "CA_AccentViolet" } },
    floors: [
      { id: "arena", level: 1, y: 0.58, ceiling: 4.1, round: 10.7, porch: [-2.5, 10.4, 2.5, 12.1], facade: { ring: "windows" }, finish: CONCRETE },
      { id: "gallery", level: 2, y: 4.7, ceiling: 9.0, round: 10.7, voids: [[-6, -3.4, 6, 6]], facade: { ring: "solid" }, finish: CARPET },
    ],
    entrance: { z: 12.25, inside: 8.6, outside: 15.3 },
    apron: [{ rect: [-2.6, 12.3, 2.6, 12.7], y: 0.56 }, { rect: [-2.6, 12.7, 2.6, 13.1], y: 0.28 }],
  });
  p.stairs(-2.5, -10.1, [{ from: "arena", to: "gallery", steps: 12 }]).lift(1.41, -9.07);
  p.on("arena")
    .room("team-room-west", [-10.7, -3.4, -6.4, 3.4], 1, CARPET).room("team-room-east", [6.4, -3.4, 10.7, 3.4], 1, CARPET).room("lift-lobby", [-2.6, -10.7, 2.6, -4.6], 0.9).room("main-stage", [-6.4, -4.6, 6.4, 2.4], 1, CONCRETE).room("stands", [-6.4, 2.4, 6.4, 6.6], 0.8).room("foyer", [-10.7, -10.7, 10.7, 12.2], 0.95, TERRAZZO);
  for (const s of [-1, 1]) {
    const side = s < 0 ? "west" : "east";
    const x = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    p.wall(`${side}-front`, "glass", [s * 6.4, -3.4], [s * 6.4, 3.4], [2.4]);
    for (const z of [-3.4, 3.4]) p.wall(`${side}-${z < 0 ? "north" : "south"}`, "timber", [x(6.4, 10.1)[0], z], [x(6.4, 10.1)[1], z]);
    p.group(s * 9.0, -0.6, s * -90, [["battle-desk", -0.9, 0], ["battle-desk", 0.9, 0], ["gaming-chair", -0.9, 0.85, 180], ["gaming-chair", 0.9, 0.85, 180]]).put("wall-display", s * 8.3, -3.33, 0, 1.6).put("sofa", s * 8.3, 2.85, 180).put("plant-tall", s * 6.9, -2.9)
      .label(s < 0 ? "TEAM ONE" : "TEAM TWO", s * 6.33, 0, 2.75, 0.24, s * -90, s < 0 ? "CA_AccentCyan" : "CA_AccentWarm")
      // The match: three desks a side on the stage, turned to each other and to the audience
      .group(s * 2.6, -1.4, s * -60, [["battle-desk", -1.75, 0, 0], ["battle-desk", 0, 0], ["battle-desk", 1.75, 0]]);
    p.group(s * 2.6, -1.4, s * -60, [["gaming-chair", -1.75, 0.85, 180], ["gaming-chair", 0, 0.85, 180], ["gaming-chair", 1.75, 0.85, 180]]);
    for (const [i, z] of [3.3, 4.3, 5.3].entries()) {
      p.platform(`stand-${side}-${i + 1}`, [...[x(1.2, 6.2)[0], z - 0.3], x(1.2, 6.2)[1], z + 0.7], 0.3 * (i + 1), "CA_Oak");
      p.put("seat-row", s * 2.5, z + 0.35, 180, 0.3 * (i + 1)).put("seat-row", s * 4.95, z + 0.35, 180, 0.3 * (i + 1));
    }
    p.put("trophy-stand", s < 0 ? -4.7 : 3.6, s < 0 ? 8.8 : 8.2).put("plant-tall", s * 6.0, 8.0).put("bench", s * 7.6, 5.6, s * -130);
  }
  p.platform("stage", [-5.4, -4.2, 5.4, 1.6], 0.28, "CA_Oak").put("lectern", 0, 0.6, 0, 0.28)
    .put("arena-screen", 0, -3.55, 0, 5.4).put("light-truss", -3, 1.4, 0, 7.6).put("light-truss", 3, 1.4, 0, 7.6).put("light-truss", -3, -1.6, 0, 7.6).put("light-truss", 3, -1.6, 0, 7.6)
    .put("entrance-mat", 0, 10.9).put("counter", -4.2, 7.0, 45).put("info-kiosk", 2.0, 8.4, -90)
    .put("goods-shelf", -8.3, -4.6, 60).put("kitchenette", 5.4, -7.7, -38).put("coffee-machine", 5.95, -7.23, -38, 0.92).cafe(4.4, -5.6, 60).put("vending", -5.6, -7.9, 38).lounge(-4.4, -5.4, 40, { chairs: 0, plant: false })
    .label("MAIN STAGE", 0, -3.35, 3.7, 0.24)
    .person("host", "host", -1.0, -3.2, 0, "stand", "Man_Business").person("receptionist", "receptionist", -4.9, 6.35, 45, "stand", "Woman_Dress").person("player-1", "developer", -8.15, -1.5, -90, "sit", "Man_Hoodie").person("player-2", "developer", 8.15, 0.3, 90, "sit", "Woman_Street")
    .use("reception", "reception", [-3.3, 7.9], [-4.9, 6.35], 1.3, "receptionist").use("directory", "directory", [1.2, 8.4], [2, 8.4], 0.9).use("stage", "stage", [0, 1.15], [0, -3.3], 1).use("coffee", "coffee", [5.45, -6.6], [5.95, -7.23], 1).use("practice-desk", "computer", [-7.6, 1.2], [-9, 0.3], 1.2).use("talk-player", "staff", [8.0, 1.4], [8.15, 0.3], 1.2, "player-2").use("trophies", "exhibit", [3.6, 9.1], [3.6, 8.2], 0.9);

  p.on("gallery")
    .room("commentary", [-10.7, -3.4, -6.6, 3.0], 1).room("sky-lounge", [6.0, -8, 10.7, 6], 1, OAK).room("hall-of-fame", [-6.6, 6, 6.6, 10.7], 1, OAK).room("lift-lobby", [-2.6, -10.7, 2.6, -4.4], 0.9).room("gallery-ring", [-10.7, -10.7, 10.7, 10.7], 1)
    .wall("void-n", "rail", [-6, -3.4], [6, -3.4]).wall("void-s", "rail", [-6, 6], [6, 6]).wall("void-w", "rail", [-6, -3.4], [-6, 6]).wall("void-e", "rail", [6, -3.4], [6, 6])
    .wall("booth-east", "glass", [-7.2, -3.0], [-7.2, 2.6]).wall("booth-south", "glass", [-10.2, 2.6], [-7.2, 2.6], [-7.9]).wall("booth-north", "timber", [-10.2, -3.0], [-7.2, -3.0])
    .group(-7.75, -0.3, -90, [["ops-console", -1.0, 0], ["ops-console", 0.8, 0], ["task-chair", -1.0, 0.8, 180], ["task-chair", 0.8, 0.8, 180]]).put("wall-display", -8.7, -2.93, 0, 1.6).label("COMMENTARY", -7.13, 0.8, 2.75, 0.2, 90)
    .lounge(8.4, 1.9, -90, { chairs: 1, plant: false }).lounge(7.5, -4.0, -60, { chairs: 0 }).cafe(7.4, 5.6).put("beanbag", 7.2, -1.2, 200)
    .put("trophy-stand", -3.2, 8.7, 180).put("trophy-stand", -1.6, 9.1, 180).put("trophy-stand", 0, 9.3, 180).put("trophy-stand", 1.6, 9.1, 180).put("trophy-stand", 3.2, 8.7, 180).put("award-shelf", -5.4, 7.9, 145).put("award-shelf", 5.4, 7.9, -145)
    .put("plant-tall", -7.8, 5.6).put("bench", -6.9, 4.4, 90).put("bookshelf", -5.3, -8.6, 32).put("beanbag", -5.4, -5.6, 100).put("beanbag", -6.8, -5.2, 60)
    .label("HALL OF FAME", 0, 6.07, 1.25, 0.18)
    .person("commentator", "host", -8.55, -1.3, 90, "sit", "Woman_Suit").person("curator", "curator", 2.6, 7.2, 200, "stand", "Woman_Casual")
    .use("arena-view", "view", [0, 6.7], [0, 0], 1.6).use("hall-of-fame", "career", [0, 8.4], [0, 9.3], 1).use("talk-commentator", "staff", [-9.0, 0.6], [-8.55, -1.3], 1.4, "commentator").use("talk-curator", "staff", [2.0, 7.9], [2.6, 7.2], 0.9, "curator");
  p.write();
}

/** Developer Marketplace: one glazed hall, exhibitions left and right of a service island. */
function developerMarketplace() {
  const p = new Plan("developer-marketplace", {
    theme: { rooms: { CA_Wall: "CA_WallWarm", CA_Carpet: "CA_CarpetSand" }, furniture: { CA_CanvasTeal: "CA_CanvasWarm", CA_Fabric: "CA_Canvas" } },
    floors: [{ id: "market-hall", level: 1, y: 0.14, ceiling: 5.35, rect: [-7.1, -5, 7.1, 5], facade: GLASS, finish: TERRAZZO }],
    entrance: { z: 5.2, y: 0.12, inside: 2.9 },
  });
  p.on("market-hall")
    .room("project-gallery", [-7.1, -5, -3.2, 5], 1, OAK).room("presentation-corner", [3.2, -5, 7.1, 0.4], 1, CARPET).room("cafe", [3.2, 0.4, 7.1, 5], 1, OAK).room("market-square", [-3.2, -5, 3.2, 5], 1)
    .put("entrance-mat", 0, 3.9).put("counter", 0, 0.2).put("counter", 0, -1.7, 180).wall("market-sign", "timber", [-1.35, -0.75], [1.35, -0.75]).put("plant-tall", -1.85, -0.7).put("plant-tall", 1.85, -0.7, 60)
    .label("MARKETPLACE", 0, -0.68, 3.1, 0.34).label("MARKETPLACE", 0, -0.82, 3.1, 0.34, 180)
    .put("stall", -1.7, -4.1).put("stall", 1.7, -4.1).put("info-kiosk", 2.2, 2.9, -60)
    .row("plinth", 4, [-6.4, -3.9], [0, 1.6], 90).row("plinth", 3, [-4.4, -3.1], [0, 1.6], 90).put("bench", -4.4, 2.2, 90).put("planter-box", -6.6, 3.4, 90).put("easel-screen", -5.6, 4.3, 160)
    .put("projection-wall", 5.2, -4.85, 0, 2.0).put("seat-row", 5.3, -2.3, 180).put("seat-row", 5.3, -1.3, 180).put("lectern", 3.8, -3.9)
    .put("kitchenette", 6.75, 1.9, -90).put("coffee-machine", 6.72, 2.6, -90, 0.92).cafe(4.3, 1.6, 90).cafe(4.3, 3.9).put("goods-shelf", 3.4, -0.4, 90)
    .hang("light-truss", 0, 1.6, 0, 0.1).hang("light-truss", -5.3, -1.6, 90, 0.1).hang("linear-pendant", 0, -0.7, 90, 0.6).hang("pendant", 4.3, 1.6, 0).hang("pendant", 4.3, 3.9, 0).hang("hanging-planter", -3.2, 0, 90).hang("hanging-planter", 3.0, 3, 90).hang("hanging-planter", -3.2, 3, 90)
    .person("receptionist", "host", 0.5, -0.35, 0, "stand", "Woman_Dress").person("curator", "curator", -5.5, -4.2, 40, "stand", "Man_Casual").person("host", "host", 1.7, -4.75, 0, "stand", "Woman_Casual")
    .use("reception", "reception", [0, 1.15], [0.5, -0.35], 1.4, "receptionist").use("directory", "directory", [1.6, 3.3], [2.2, 2.9], 0.9).use("project-plinths", "projects", [-5.4, -1.5], [-6.4, -2.3], 1.2).use("stall", "exhibit", [1.7, -2.95], [1.7, -4.1], 1).use("presentation", "stage", [4.2, -3.1], [5.2, -4.8], 0.9).use("coffee", "coffee", [5.95, 2.6], [6.7, 2.6], 0.9).use("talk-curator", "staff", [-5.4, -3.3], [-5.5, -4.2], 1, "curator");
  p.write();
}

/** Developer Tower: a grand lobby, two working floors, and far above them the sky lounge. */
function developerTower() {
  const p = new Plan("developer-tower", {
    theme: { rooms: { CA_Oak: "CA_Walnut", CA_Walnut: "CA_Ink", CA_Carpet: "CA_CarpetSand" }, furniture: { CA_CanvasTeal: "CA_Paint", CA_CanvasWarm: "CA_Canvas", CA_Fabric: "CA_Leather" } },
    floors: [
      { id: "grand-lobby", level: 1, y: 0.64, ceiling: 4.4, half: 8.8, facade: GLASS, finish: TERRAZZO },
      { id: "dev-floor", level: 2, y: 6.3, ceiling: 9.75, half: 5.6, facade: GLASS, finish: CARPET },
      { id: "collab-floor", level: 3, y: 10.35, ceiling: 13.8, half: 5.6, facade: GLASS, finish: OAK },
      { id: "sky-floor", level: 11, y: 46.75, ceiling: 50.2, half: 3.95, facade: GLASS, finish: OAK },
    ],
    entrance: { z: 9.3, outside: 12.9, inside: 5.6 },
    apron: [{ rect: [-10, 9.0, 10, 10.05], y: 0.6 }, { rect: [-3.4, 10.05, 3.4, 10.3], y: 0.45 }],
  });
  p.stairs(-5.4, -5.4, [{ from: "grand-lobby", to: "dev-floor", steps: 16 }, { from: "dev-floor", to: "collab-floor", steps: 12 }]).lift(-1.49, -2.8, { speed: 6.5 });
  p.on("grand-lobby")
    .room("lift-lobby", [-5.6, -5.6, -0.4, 1.4], 0.9).room("exhibition", [-8.8, -8.8, 8.8, -5.6], 1, OAK).room("cafe", [4.6, -5.6, 8.8, 1.6], 1, OAK).room("lounge", [4.6, 1.6, 8.8, 8.8], 1, OAK).room("innovation-display", [-8.8, 1.4, -4.4, 8.8], 1).room("reception", [-8.8, -5.6, 8.8, 8.8], 1)
    .wall("brand-wall", "timber", [0, -0.6], [4.2, -0.6])
    .put("reception-desk", 2.1, 1.1).put("task-chair", 1.3, 0.1, 12).put("entrance-mat", 0, 7.6).label("CODEARENA", 2.1, -0.53, 2.45, 0.42).hang("ceiling-slats", 2.1, 1.4).hang("pendant", 1.1, 1.2).hang("pendant", 2.1, 1.2).hang("pendant", 3.1, 1.2)
    .row("turnstile", 3, [-3.9, 1.9], [1.3, 0]).put("city-model", -6.7, 5.0, 90).put("info-kiosk", -3.1, 5.6, 90).put("easel-screen", -8.1, 7.7, 130).put("wall-display", -8.7, 2.6, 90, 1.6)
    .lounge(6.8, 4.2, -90).put("plant-tall", 8.2, 8.2).put("plant-tall", -8.2, -4.4).put("planter-box", 4.4, 6.6, 90).put("bookshelf", 8.55, 7.0, -90)
    .put("kitchenette", 8.42, -2.4, -90).put("coffee-machine", 8.38, -1.7, -90, 0.92).cafe(5.8, -4.2, 90).cafe(5.8, -1.8, 90).cafe(5.8, 0.5, 90).hang("pendant", 5.8, -4.2).hang("pendant", 5.8, -1.8).hang("pendant", 5.8, 0.5)
    .row("plinth", 5, [-5, -7.6], [2.3, 0]).put("award-shelf", 7.4, -8.5).put("robot-arm", 7.0, -6.8, 200).put("bench", -7.6, -2.2, 90).put("tree-indoor", 2.6, -3.6).put("bench", 2.6, -5.0, 180).label("HALL OF PROJECTS", 0, -5.0, 3.1, 0.2)
    .column(-5.9, 5.9 + 0.9, 0.55).column(4.2, 6.4 - 4.0, 0.45).column(3.4, -6.4, 0.45).column(-7.6, -6.4, 0.45)
    .person("receptionist", "receptionist", 2.65, 0.05, 0, "stand", "Woman_Suit").person("host", "host", -5.0, 4.0, 60, "stand", "Man_Business")
    .use("reception", "reception", [2.1, 2.35], [2.65, 0.05], 1.5, "receptionist").use("directory", "directory", [-2.3, 5.6], [-3.1, 5.6]).use("coffee", "coffee", [7.6, -1.7], [8.4, -1.7], 0.9).use("project-hall", "projects", [-0.4, -6.6], [-0.4, -7.6], 1.2).use("city-model", "exhibit", [-5.3, 5.8], [-6.7, 5], 1.2).use("talk-host", "staff", [-4.3, 3.4], [-5, 4], 1, "host");
  p.items = p.items.filter((i) => !(i.piece === "bench" && i.at[1] === -5));
  p.labels = p.labels.filter((l) => l.text !== "HALL OF PROJECTS");

  p.on("dev-floor")
    .room("meeting-room", [1.6, -5.6, 5.6, -1.6], 0.95, OAK).room("lift-lobby", [-5.6, -5.6, 1.6, 0], 0.9).room("dev-workspace", [-5.6, -5.6, 5.6, 5.6], 1)
    .wall("meet-west", "timber", [1.6, -5.6], [1.6, -1.6]).wall("meet-south", "glass", [1.6, -1.6], [5.6, -1.6], [2.4])
    .meeting(3.8, -3.8, 0, "meeting-table", 3).put("wall-display", 1.67, -3.8, 90, 1.6).hang("linear-pendant", 3.8, -3.8, 90)
    .pod(-3.4, 3.0, 2).pod(0.6, 3.0, 2).group(4.9, 2.4, -90, [["workstation", 0, 0.41], ["task-chair", 0, 1.3, 0]]).put("bookshelf", 0.95, -5.4).put("printer", -0.5, -5.2, 0, 0.74).put("credenza", -0.75, -5.3).put("plant-tall", 5.1, 5.1).put("whiteboard", 5.0, -0.7, -60)
    .person("developer-1", "developer", -2.1, 2.2, -90, "sit", "Man_Hoodie").person("developer-2", "developer", -0.7, 3.8, 90, "sit", "Woman_Casual").person("team-lead", "teamLead", 4.0, -0.4, 20, "stand", "Woman_Backpacker")
    .use("developer-desk", "computer", [1.9, 1.3], [1, 2.2], 1.1).use("meeting-display", "projects", [2.3, -2.6], [1.7, -3.8], 1.3).use("team-board", "roadmap", [4.6, 0.2], [5, -0.7], 0.9).use("talk-developer", "staff", [-1.5, 1.4], [-2.1, 2.2], 1.05, "developer-1").use("talk-lead", "staff", [3.4, 0.4], [4, -0.4], 0.95, "team-lead");

  p.on("collab-floor")
    .room("training-room", [1.0, -5.6, 5.6, 0.4], 1, CARPET).room("lift-lobby", [-5.6, -5.6, 1.0, 0], 0.9).room("collaboration", [-5.6, -5.6, 5.6, 5.6], 1)
    .wall("train-west", "timber", [1, -5.6], [1, 0.4]).wall("train-south", "glass", [1, 0.4], [5.6, 0.4], [1.8])
    .put("projection-wall", 3.3, -5.53, 0, 1.9).put("lectern", 5.0, -4.7);
  for (const z of [-3.4, -1.9, -0.6]) p.group(3.3, z, 0, [["class-desk", -0.9, -0.3], ["class-desk", 0.8, -0.3], ["meeting-chair", -1.2, 0.33, 180], ["meeting-chair", -0.55, 0.33, 180], ["meeting-chair", 0.5, 0.33, 180], ["meeting-chair", 1.15, 0.33, 180]]);
  p.lounge(-3.6, 3.4, 90, { chairs: 1 }).meeting(2.6, 3.4, 0, "community-table", 3, "stool").put("whiteboard", 5.1, 2.0, -70).put("study-booth", -0.4, 4.6, 180).put("phone-booth", -4.9, 0.9, 90).put("plant-tall", 5.1, 5.1).put("award-shelf", -0.4, -5.38).hang("linear-pendant", 2.6, 3.4, 90)
    .person("instructor", "instructor", 3.6, -4.6, 0, "stand", "Man_Casual").person("researcher", "researcher", 4.3, 4.6, 200, "stand", "Woman_Dress")
    .use("training", "skills", [1.6, -4.0], [3.3, -5.5], 1).use("awards", "career", [-0.3, -4.5], [-0.4, -5.4], 0.9).use("talk-instructor", "staff", [2.9, -4.2], [3.6, -4.6], 1, "instructor").use("talk-researcher", "staff", [4.7, 3.9], [4.3, 4.6], 0.9, "researcher");

  p.on("sky-floor")
    .room("lift-lobby", [-3.95, -3.95, -0.4, 0], 0.9).room("sky-lounge", [-3.95, -3.95, 3.95, 3.95], 1)
    .put("executive-desk", 2.2, -2.2, 0).put("executive-chair", 2.2, -3.2, 0).put("meeting-chair", 1.7, -1.0, 180).put("meeting-chair", 2.7, -1.0, 176).put("rug", -1.8, 2.3).put("sofa", -1.8, 3.4, 180).put("coffee-table", -1.8, 2.2).put("armchair", -3.3, 2.2, 90).put("telescope", 3.0, 3.0, 45).put("plant-tall", 3.5, 0.9).put("plant-tall", 3.5, -3.5).put("bookshelf", 0.2, -3.75).put("planter-box", 1.0, 3.65)
    .hang("pendant", -1.8, 2.2).hang("linear-pendant", 2.2, -2.0, 90)
    .person("ceo", "ceo", 2.2, -3.2, 0, "sit", "Man_Business")
    .use("skyline", "view", [2.3, 2.3], [3, 3], 1).use("career-desk", "career", [2.2, -1.15], [2.2, -3.2], 1.1, "ceo");
  p.write();
}

/** Node.js Building: the event loop in the lobby, a server room, an API classroom and a data studio. */
function nodejsBuilding() {
  const p = new Plan("nodejs-building", {
    theme: { rooms: { CA_Walnut: "CA_Ink", CA_Carpet: "CA_CarpetMoss" }, furniture: { CA_Walnut: "CA_Plastic", CA_CanvasTeal: "CA_FabricMoss", CA_CanvasWarm: "CA_FabricMoss", CA_AccentCyan: "CA_AccentEmerald", CA_AccentBlue: "CA_AccentEmerald" } },
    floors: [
      { id: "runtime-lobby", level: 1, y: 0.2, ceiling: 4.6, half: 5.5, facade: GLASS, finish: CONCRETE },
      { id: "api-floor", level: 2, y: 5.4, ceiling: 8.9, half: 5.5, facade: GLASS, finish: OAK },
      { id: "data-floor", level: 3, y: 9.6, ceiling: 13.1, half: 5.5, facade: GLASS, finish: CARPET },
    ],
    entrance: { z: 5.8, y: 0.14, inside: 3.2 },
  });
  p.stairs(-5.35, -5.35, [{ from: "runtime-lobby", to: "api-floor", steps: 15 }, { from: "api-floor", to: "data-floor", steps: 12 }]).lift(-1.44, -4.32);
  p.on("runtime-lobby")
    .room("server-room", [0.6, -5.5, 5.5, -1.4], 0.7).room("lift-lobby", [-5.5, -5.5, 0.6, -0.4], 0.9).room("cafe", [2.4, -1.4, 5.5, 5.5], 1, OAK).room("reception", [-5.5, -1.4, 5.5, 5.5], 1)
    .wall("server-west", "solid", [0.6, -5.5], [0.6, -1.4]).wall("server-south", "glass", [0.6, -1.4], [5.5, -1.4], [1.4])
    .put("reception-desk", 0.3, 0.5).put("task-chair", -0.5, -0.5, 12).put("entrance-mat", 0, 4.4).label("NODE.JS", 3.2, -1.33, 2.9, 0.34, 0, "CA_AccentEmerald")
    .put("globe-table", -3.6, 2.0).put("info-kiosk", -4.6, 4.3, 120).put("plant-tall", -5.0, 0.4).put("plant-tall", 5.0, 4.9)
    .row("server-rack", 6, [1.9, -4.7], [0.62, 0]).put("cooling-unit", 4.6, -2.0, 180).put("cable-tray", 3.2, -4.7, 0, 2.9)
    .put("kitchenette", 5.15, 1.0, -90).put("coffee-machine", 5.12, 1.7, -90, 0.92).cafe(3.4, 3.2, 90).hang("pendant", 3.4, 3.2).hang("ceiling-slats", 0, 1.0)
    .person("receptionist", "receptionist", 0.85, -0.5, 0, "stand", "Man_Casual")
    .use("reception", "reception", [0.3, 1.75], [0.85, -0.5], 1.4, "receptionist").use("directory", "directory", [-3.8, 3.8], [-4.6, 4.3]).use("event-loop", "exhibit", [-2.6, 2.4], [-3.6, 2], 1.1).use("server-racks", "servers", [3.2, -3.4], [3.2, -4.7], 1.2).use("coffee", "coffee", [4.35, 1.7], [5.1, 1.7], 0.9);
  p.on("api-floor")
    .room("api-lab", [-0.2, -5.5, 5.5, 5.5], 1).room("lift-lobby", [-5.5, -5.5, -0.2, 0], 0.9).room("study-lounge", [-5.5, -5.5, 5.5, 5.5], 1)
    .wall("api-west", "glass", [-0.2, -5.5], [-0.2, 5.5], [0.6]).put("projection-wall", 2.8, -5.43, 0, 1.95).put("lectern", 4.8, -4.6);
  for (const z of [-3.0, -1.5, 1.6, 3.1]) p.group(3.0, z, 0, [["class-desk", -1.1, -0.3], ["class-desk", 1.1, -0.3], ["task-chair", -1.1, 0.42, 180], ["task-chair", 1.1, 0.42, 180]]);
  p.hang("linear-pendant", 2.0, 0, 0).hang("linear-pendant", 4.0, 0, 0).put("whiteboard", 2.8, 5.05, 180).label("API LAB", -0.27, 2.4, 2.75, 0.2, -90)
    .lounge(-3.2, 3.9, 90, { chairs: 1, plant: false }).put("bookshelf", -0.45, -1.8, -90).put("phone-booth", -4.8, 1.4, 90)
    .person("instructor", "instructor", 2.3, -4.5, 0, "stand", "Woman_Backpacker").person("developer-1", "developer", 1.9, 2.0, 180, "sit", "Man_Hoodie")
    .use("api-computer", "computer", [3.0, 0.2], [4.1, 1.3], 1.3).use("bookshelf", "bookshelf", [-1.3, -1.7], [-0.45, -1.8], 1.1).use("talk-instructor", "staff", [2.3, -3.8], [2.3, -4.5], 0.9, "instructor");
  p.on("data-floor")
    .room("meeting-room", [0.6, -5.5, 5.5, -1.2], 0.95, OAK).room("lift-lobby", [-5.5, -5.5, 0.6, 0], 0.9).room("data-studio", [-5.5, -5.5, 5.5, 5.5], 1)
    .wall("meet-west", "timber", [0.6, -5.5], [0.6, -1.2]).wall("meet-south", "glass", [0.6, -1.2], [5.5, -1.2], [1.4])
    .meeting(3.2, -3.4, 0).put("wall-display", 3.2, -5.43, 0, 1.6).hang("linear-pendant", 3.2, -3.4, 90)
    .pod(-3.0, 3.0, 2).pod(1.6, 3.0, 2).put("whiteboard", 4.9, 0.4, -70).put("server-rack", 4.9, 4.9, 180).put("plant-tall", -5.0, 0.4)
    .person("team-lead", "teamLead", 4.0, 0.9, 40, "stand", "Man_Backpacker").person("developer-2", "developer", 2.9, 2.2, -90, "sit", "Woman_Casual")
    .use("skills", "skills", [4.2, 0.1], [4.9, 0.4], 0.75).use("data-display", "projects", [1.2, -4.6], [3.2, -5.4], 1).use("talk-lead", "staff", [3.4, 0.4], [4, 0.9], 0.75, "team-lead").use("data-desk", "computer", [-0.6, 1.4], [1.2, 2.2], 1.1);
  p.write();
}

const LAYOUTS = {
  "learning-academy": learningAcademy, "innovation-hub": innovationHub, "cloud-data-center": cloudDataCenter, "open-source-lab": openSourceLab,
  "coding-arena": codingArena, "developer-marketplace": developerMarketplace, "developer-tower": developerTower, "nodejs-building": nodejsBuilding,
};
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(LAYOUTS)) LAYOUTS[id]();
