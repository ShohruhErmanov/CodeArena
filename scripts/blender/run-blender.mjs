#!/usr/bin/env node
/**
 * Runs a CodeArena Blender script headless and verifies its output.
 *
 *   node scripts/blender/run-blender.mjs <script.py> <out.glb> [<out.blend> [script arguments]]
 *
 * Blender is found via BLENDER_PATH, then the default install locations.
 * The first production models and their sources are never written to: see scripts/assets/protected-assets.mjs.
 * The script runs with --factory-startup so user add-ons/preferences cannot change the output.
 */
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { isProtectedAsset } from "../assets/protected-assets.mjs";

const [script, outGlb, outBlend, ...extra] = process.argv.slice(2);
if (!script || !outGlb) {
  console.error("usage: node scripts/blender/run-blender.mjs <script.py> <out.glb> [<out.blend>]");
  process.exit(2);
}
const original = [outGlb, outBlend].find((file) => file && isProtectedAsset(file));
if (original) {
  console.error(`${original} is a protected original. Write to .cache/assets/ instead.`);
  process.exit(2);
}

const candidates = [
  process.env.BLENDER_PATH,
  "C:/Program Files/Blender Foundation/Blender 4.5/blender.exe",
  "C:/Program Files/Blender Foundation/Blender 4.4/blender.exe",
  "/Applications/Blender.app/Contents/MacOS/Blender",
  "/usr/bin/blender",
].filter(Boolean);
const blender = candidates.find((candidate) => existsSync(candidate));
if (!blender) {
  console.error("Blender not found. Install Blender 4.x or set BLENDER_PATH.");
  process.exit(1);
}

const args = ["--background", "--factory-startup", "--python", path.resolve(script), "--", path.resolve(outGlb)];
if (outBlend) args.push(path.resolve(outBlend), ...extra);

console.log(`> ${blender} ${args.join(" ")}`);
const result = spawnSync(blender, args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
const reportLine = output.split(/\r?\n/).find((line) => line.startsWith("CODEARENA_EXPORT_REPORT "));

if (result.status !== 0 || !reportLine) {
  console.error(output.split(/\r?\n/).slice(-40).join("\n"));
  console.error(`Blender exited with ${result.status}; no export report found.`);
  process.exit(1);
}
if (!existsSync(outGlb) || statSync(outGlb).size === 0) {
  console.error(`Export reported success but ${outGlb} is missing or empty.`);
  process.exit(1);
}

const report = JSON.parse(reportLine.slice("CODEARENA_EXPORT_REPORT ".length));
console.log(JSON.stringify(report, null, 2));
