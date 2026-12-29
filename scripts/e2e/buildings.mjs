// Into every building of the registry with E, to every colleague and object inside, and out again, in a real browser.
//   npm run build && npm run api:build && node scripts/e2e/buildings.mjs [--shots=.cache/e2e/buildings] [--only=company-hq,…]
// Without an account: what stands there has to answer to everybody. `stand` replaces the walking; E is pressed on the keyboard.
import { parseArgs } from "node:util";
import { openPlayer } from "./player.mjs";
import { startWorld } from "./world.mjs";

const { values: options } = parseArgs({ options: { shots: { type: "string" }, only: { type: "string" } } });
const world = await startWorld();
const p = await openPlayer({ url: world.url, shots: options.shots, locale: "en" });
const { LOCATIONS } = await world.readSite("features/locations/registry/locations.ts");
const { companyInterior } = await world.readSite("features/company-interiors/data/companies.ts");
const { createSession } = await world.readSite("features/company-interiors/systems/interiorState.ts");
const buildings = LOCATIONS.filter((l) => companyInterior(l.id) && (!options.only || options.only.split(",").includes(l.id)));

const dialog = "document.querySelector('[role=dialog]')?.innerText.trim().split('\\n')[0]";
const notice = "[...document.querySelectorAll('[role=status], [aria-live]')].map((e) => e.innerText).join(' ').trim()";
const place = (x, y, z, yaw = Math.PI) => p.evaluate(`(() => { const r = __codearena.runtime; Object.assign(r.character, { x: ${x}, z: ${z}, y: ${y}, yaw: ${yaw}, vx: 0, vz: 0 }); r.cameraYaw = ${yaw} + Math.PI; return true; })()`);
let failed = 0;
try {
  for (const { id, point } of buildings) {
    await p.go("/?debug");
    await p.until("the city", `!!window.__codearena && !!document.querySelector('[aria-label="Open the city map"]') && !document.querySelector("[aria-busy=true]")`, 120_000);
    await p.sleep(2500);
    const { plan, stations } = createSession(id);
    const exit = stations.find((s) => s.kind === "exit");
    const seen = { answered: 0, other: [], silent: [] };
    try {
      await p.stand(point[0], point[1], Math.PI);
      await p.sleep(3500);
      // The practice building opens a panel first; its button leads in.
      for (let i = 0; i < 20; i += 1) {
        await p.press("e");
        await p.sleep(700);
        for (const words of ["Enter the building", "Go inside", "Enter"]) if (await p.has("button", words)) { await p.click("button", words); break; }
        await p.sleep(700);
        if ((await p.spot()).z < exit.point[1] + 1.2) break;
      }
      await p.sleep(3000);
      const inside = await p.spot();
      if (!(inside.z < exit.point[1] + 1.2)) throw new Error(`still outside, at ${JSON.stringify(inside)}, the door is at ${exit.point}\n${await p.look()}`);
      await p.shot(`${id}-in`);
      for (const floor of plan.layout.floors) {
        for (const s of stations.filter((t) => t.floorId === floor.id && t.object)) {
          await place(s.point[0], floor.y, s.point[1]);
          await p.sleep(500);
          const before = await p.evaluate(notice);
          await p.press("e");
          await p.sleep(450);
          const said = await p.evaluate(dialog);
          const other = said ? null : await p.evaluate(notice);
          // A panel opens; coffee is brewed; a computer or the server cabinet takes the camera or shows a line.
          if (said) seen.answered += 1; else (other !== before ? seen.other : seen.silent).push(`${floor.id}/${s.object.id}${other !== before ? ` (${other.replace(before, "").trim().replace(/\s+/g, " ").slice(0, 60)})` : ""}`);
          for (let i = 0; i < 3 && (await p.evaluate("!!document.querySelector('[role=dialog]')")); i += 1) { await p.press("Escape"); await p.sleep(250); }
          if ((await p.evaluate("location.pathname")) !== "/") throw new Error(`${s.object.id} left the city for ${await p.evaluate("location.pathname")}`);
        }
        const spot = stations.find((t) => t.floorId === floor.id && t.object);
        if (spot) { await place(spot.point[0], floor.y, spot.point[1], 0.6); await p.sleep(1200); await p.shot(`${id}-${floor.id}`); }
      }
      await place(exit.point[0], plan.layout.floors[0].y, exit.point[1], 0);
      await p.sleep(700);
      await p.press("e");
      await p.until("the street", `__codearena.runtime.character.z > ${exit.point[1] + 1.2}`, 15_000);
      console.log(`ok   ${id}: ${plan.layout.floors.length} floors, ${seen.answered} panels opened${seen.other.length ? `, otherwise: ${seen.other.join(", ")}` : ""}${seen.silent.length ? `, silent: ${seen.silent.join(", ")}` : ""}`);
    } catch (error) {
      failed += 1;
      await p.shot(`${id}-failed`);
      console.log(`FAIL ${id}: ${error.message.slice(0, 900)}`);
    }
  }
  console.log(p.problems.length ? `The browser complained:\n${[...new Set(p.problems)].join("\n")}` : "The browser had nothing to complain about.");
} finally {
  await p.close();
  await world.stop();
}
process.exit(failed || p.problems.length ? 1 : 0);
