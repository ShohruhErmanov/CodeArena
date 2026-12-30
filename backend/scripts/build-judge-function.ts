import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { packageMounts, jsdomMounts, type Mount } from "../src/modules/practice/javascript/sandbox-libraries.js";
import { reactMounts } from "../src/modules/practice/react/react-libraries.js";
import { zip, type ZipEntry } from "./lib-zip.js";

/**
 * Packs what AWS Lambda needs to run players' code: `function.zip`, and `libraries.zip`, a layer with the libraries the
 * Docker sandbox gets as mounts. They land in `.cache/judge/`. Run it again after a library or the function changes.
 *
 * Usage: npm --prefix backend run judge:build
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const target = path.join(root, ".cache", "judge");

/** Lambda takes 250 MB unpacked, function and layers together. */
const MAX_UNPACKED = 250 * 1024 * 1024;
/** Types, source maps and texts are never loaded. The compiler's own declarations stay out as well: the harness only translates. */
const UNUSED = /\.(?:d\.[cm]?ts|map|md|markdown|flow)$/;

function filesOf(source: string): string[] {
  if (statSync(source).isFile()) return [source];
  return readdirSync(source, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules" || entry.name === ".cache") return []; // nested packages are mounts of their own
    return entry.isDirectory() || !UNUSED.test(entry.name) ? filesOf(path.join(source, entry.name)) : [];
  });
}

/** Lambda unpacks a layer into /opt, where the mounts lie in the container too. */
const entriesOf = ({ source, target: place }: Mount): ZipEntry[] =>
  filesOf(source).map((file) => ({ name: path.posix.join(path.posix.relative("/opt", place), path.relative(source, file).split(path.sep).join("/")), content: readFileSync(file) }));

function save(name: string, entries: ZipEntry[]): number {
  const unpacked = entries.reduce((sum, { content }) => sum + content.length, 0);
  const archive = zip(entries);
  writeFileSync(path.join(target, name), archive);
  console.log(`${name}: ${entries.length} files, ${(unpacked / 1e6).toFixed(1)} MB, packed ${(archive.length / 1e6).toFixed(1)} MB`);
  return unpacked;
}

mkdirSync(target, { recursive: true });
const code = readFileSync(path.join(root, "backend/dist/src/modules/assessments/runner/judge-function.js"));
const libraries = [...jsdomMounts(), ...reactMounts(), ...packageMounts("express")].flatMap(entriesOf);
const unpacked = save("function.zip", [{ name: "index.mjs", content: code }]) + save("libraries.zip", libraries);
if (unpacked > MAX_UNPACKED) throw new Error("Too large for AWS Lambda");
