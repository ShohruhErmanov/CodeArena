// Turns a V8 CPU profile of the built app into "which source file and function took the time", using its source maps.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { originalPositionFor, TraceMap } from "@jridgewell/trace-mapping";

const maps = new Map();
function mapFor(dist, url) {
  const file = path.join(dist, "assets", path.basename(new URL(url).pathname)) + ".map";
  if (!maps.has(file)) maps.set(file, existsSync(file) ? new TraceMap(readFileSync(file, "utf8")) : null);
  return maps.get(file);
}
const short = (source) => source.replace(/^(\.\.\/)+/, "").replace(/^.*node_modules\//, "~");

function place(dist, { url, lineNumber, columnNumber, functionName }) {
  if (!url?.startsWith("http")) return functionName || "(native)";
  const map = mapFor(dist, url);
  const at = map && originalPositionFor(map, { line: lineNumber + 1, column: columnNumber });
  return at?.source ? `${short(at.source)}:${at.line} ${at.name ?? functionName}` : `${path.basename(url)} ${functionName}`;
}

/**
 * Self time by function and time including callees by source line, in ms, largest first. `from` and `to` pick a part of
 * the profile, in microseconds of its own clock.
 */
export function summarize(profile, dist, count = 30, from = -Infinity, to = Infinity) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, { ...n, self: 0 }]));
  let clock = profile.startTime;
  profile.samples.forEach((id, i) => {
    clock += profile.timeDeltas[i];
    if (clock >= from && clock <= to) nodes.get(id).self += profile.timeDeltas[i] / 1000;
  });
  const self = new Map();
  const total = new Map();
  const add = (map, key, ms) => map.set(key, (map.get(key) ?? 0) + ms);
  const visit = (node, above) => {
    const key = place(dist, node.callFrame);
    let sum = node.self;
    add(self, key, node.self);
    const fresh = !above.has(key);
    if (fresh) above.add(key);
    for (const child of node.children ?? []) sum += visit(nodes.get(child), above);
    if (fresh) {
      above.delete(key);
      add(total, key, sum);
    }
    return sum;
  };
  visit(nodes.get(profile.nodes[0].id), new Set());
  const top = (map) => [...map].sort((a, b) => b[1] - a[1]).slice(0, count).map(([name, ms]) => [Math.round(ms), name]);
  return { self: top(self), total: top(total) };
}
