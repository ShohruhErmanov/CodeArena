import { randomUUID, createHash } from "node:crypto";
import { constants, existsSync } from "node:fs";
import { copyFile, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { blenderVersion, run, type Job } from "./job.js";
import { CATEGORIES, findById, readRegistry, REGISTRY_PATH, registryChange, writeRegistry, type ExternalAssetEntry } from "./registry.js";
import { CACHE, directory, inside, PLACEMENTS, publish, requireSafe } from "./workspace.js";
import { loadConfig } from "./config.js";

export const assetId = z.string().regex(/^[a-z0-9][a-z0-9-]{2,59}$/);
export const options = {
  id: assetId,
  heightMeters: z.number().finite().min(0.01).max(200).optional(),
  maxTriangles: z.number().int().positive().max(2_000_000).optional(),
  /** Turns the model about its vertical axis before measuring, so its front faces +Z in three.js. */
  yawDegrees: z.number().finite().min(-180).max(180).optional(),
  /** Also publish <id>-lite.glb, simplified to this share of the triangles, for the Low and Medium tiers. */
  liteRatio: z.number().finite().min(0.05).max(0.9).optional(),
  /** Prepare a drivable car from assets-src/external/sketchfab/<uid>/rig.json instead of joining the model. */
  rig: z.boolean().optional(),
  textureSize: z.union([z.literal(512),z.literal(1024),z.literal(2048)]).default(1024),
};
const pipelineOptions = z.object(options).strict();
type Settings = z.infer<typeof pipelineOptions>;
type Metrics = NonNullable<ExternalAssetEntry["optimized"]>;
const size = z.object({ width: z.number().nonnegative(), depth: z.number().nonnegative(), height: z.number().nonnegative() });
const stats = z.object({
  triangles: z.number().int().positive(), materials: z.number().int().nonnegative(), primitives: z.number().int().positive(),
  textures: z.array(z.object({ width: z.number().positive(), height: z.number().positive(), mimeType: z.string() })),
});
const manifest = z.object({
  settings: pipelineOptions, original: z.string(), digest: z.string(), before: z.object({triangles:z.number(),materials:z.number(),meshes:z.number()}),
  optimized: stats, size, decimated: z.number().nullable(), version: z.string(),
  rig: z.object({ parts: z.record(z.string(), z.object({ node: z.string(), pivot: z.array(z.number()).length(3), triangles: z.number() }).passthrough()),
    probes: z.record(z.string(), z.object({ z: z.number(), hit: z.string() }).nullable()) }).nullable().default(null),
  lite: z.object({ ratio: z.number(), bytes: z.number().int().positive(), digest: z.string(), optimized: stats }).nullable().default(null),
});

export async function inspectGlb(file: string) {
  const bytes = (await stat(file)).size;
  requireSafe(bytes >= 20 && bytes <= 64 * 1024 * 1024, "SIZE", "Expected a GLB under 64 MiB.");
  const b = await readFile(file);
  const len = b.readUInt32LE(12);
  requireSafe(b.toString("ascii",0,4) === "glTF" && b.readUInt32LE(4) === 2 && b.readUInt32LE(8) === bytes &&
    b.toString("ascii",16,20) === "JSON" && len > 0 && len <= 16_777_216 && 20 + len <= bytes, "BAD_GLB", "Invalid glTF binary header.");
  const data = JSON.parse(b.toString("utf8",20,20+len), (key, value) => {
    requireSafe(key.toLowerCase() !== "uri", "EXTERNAL_URI", "Only self-contained binary models are supported.");
    return value;
  });
  requireSafe(data.asset?.version === "2.0" && data.meshes?.length && data.buffers?.length &&
    (data.nodes?.length ?? 0) <= 20_000 && (data.images?.length ?? 0) <= 64, "BAD_GLB", "Invalid or oversized scene.");
  requireSafe(data.buffers.every((buffer:{byteLength:number}) => Number.isSafeInteger(buffer.byteLength) &&
    buffer.byteLength > 0 && buffer.byteLength <= 256 * 1024 * 1024) && data.buffers.length <= 4 &&
    data.accessors?.every((a:{count:number}) => Number.isSafeInteger(a.count) && a.count > 0 && a.count <= 6_000_000),
    "SIZE","Declared buffers or accessors exceed the import limit.");
  let triangles = 0;
  for (const mesh of data.meshes) for (const prim of mesh.primitives) {
    const count = data.accessors?.[prim.indices ?? prim.attributes?.POSITION]?.count;
    requireSafe((prim.mode ?? 4) === 4 && Number.isSafeInteger(count) && count > 0 && count % 3 === 0, "GEOMETRY", "Expected triangle primitives.");
    triangles += count / 3;
  }
  requireSafe(triangles > 0 && triangles <= 2_000_000, "GEOMETRY", "Triangle budget exceeded.");
  return { bytes, triangles, meshes: data.meshes.length, materials: data.materials?.length ?? 0,
    textures: data.images?.length ?? 0, digest: createHash("sha256").update(b).digest("hex") };
}

async function record(root: string, id: string) {
  const registry = await readRegistry(root);
  const entry = findById(registry, assetId.parse(id));
  requireSafe(entry, "UNKNOWN_ASSET", "No such registered asset.");
  const uid = z.string().regex(/^[a-f0-9]{32}$/).parse(entry.source.uid);
  const category = z.enum(CATEGORIES).parse(entry.category);
  const original = "assets-src/external/sketchfab/" + uid + "/source.glb";
  const publicPath = "assets/3d/external/" + category + "/" + id + ".glb";
  const litePath = "assets/3d/external/" + category + "/" + id + "-lite.glb";
  requireSafe(entry.original.file === original && (!entry.path || entry.path === publicPath), "UNSAFE_PATH", "Unexpected asset path.");
  const slug = entry.source.license.slug;
  const exception = entry.licenseException;
  const excepted = !!exception && exception.slug === slug && !!exception.reason && !!exception.approvedBy && !Number.isNaN(Date.parse(exception.approvedAt));
  const license = excepted ? slug : z.enum(["by","cc0","by-sa"]).parse(slug);
  requireSafe((excepted || loadConfig().allowedLicenses.includes(license as "by")) && entry.source.platform === "sketchfab" &&
    /^https:\/\/sketchfab\.com\//.test(entry.source.url) && /^https:\/\/sketchfab\.com\//.test(entry.source.author.profileUrl) &&
    (!entry.source.license.url || /^https?:\/\/(www\.)?creativecommons\.org\//.test(entry.source.license.url)) &&
    entry.source.author.displayName && entry.attribution?.includes(entry.source.author.displayName),
    "CREDIT", "Check licence policy and author credit.");
  requireSafe(!entry.lite || entry.lite.path === litePath, "UNSAFE_PATH", "Unexpected lite path.");
  return { registry, entry, publicPath, litePath, original, output: await inside(root,"public/"+publicPath), liteOutput: await inside(root,"public/"+litePath) };
}

function report(stdout: string, marker: string) {
  const line = stdout.split(/\r?\n/).find(l => l.startsWith(marker + " "));
  requireSafe(line, "REPORT_MISSING", "The processor did not confirm its output.");
  return JSON.parse(line.slice(marker.length + 1));
}

export async function optimize(job: Job, input: Settings) {
  const { root, signal, progress } = job;
  const settings = pipelineOptions.parse(input);
  const { id, heightMeters, maxTriangles, textureSize, yawDegrees, liteRatio, rig } = settings;
  const { entry, original, output, liteOutput } = await record(root,id);
  requireSafe(!entry.optimized && !existsSync(output) && !existsSync(liteOutput), "EXISTS", "An output already exists. Verify the current version.");
  const source = await inside(root,original);
  const before = await inspectGlb(source);
  const key = createHash("sha256").update(JSON.stringify({ settings, source: before.digest })).digest("hex");
  const pointer = await inside(root, CACHE + "/jobs/" + key + ".json");
  if (existsSync(pointer)) {
    const jobId = z.string().uuid().parse(JSON.parse(await readFile(pointer,"utf8")).jobId);
    return stage(job, id, jobId);
  }
  await progress("Checking Blender and source", 10);
  const { file, version } = await blenderVersion(job);
  const jobId = randomUUID();
  const dir = await directory(root,CACHE + "/jobs/" + jobId);
  const normalized = path.join(dir,"normalized.glb");
  const final = path.join(dir,"runtime.glb");
  const script = rig ? "scripts/blender/prepare_vehicle.py" : "scripts/blender/import_external.py";
  const args = ["--background","--factory-startup","--disable-autoexec","--offline-mode","--threads","4","--python-exit-code","1",
    "--python",await inside(root,script),"--",source,normalized,
    "--blend",path.join(dir,"model.blend"),"--preview",path.join(dir,"preview.png")];
  if (rig) {
    requireSafe(!heightMeters && !maxTriangles && !yawDegrees, "OPTIONS", "A rig sets its own height, yaw and decimation.");
    args.push("--rig", await inside(root, path.posix.dirname(original) + "/rig.json"));
  }
  if (heightMeters) args.push("--height",String(heightMeters));
  if (maxTriangles) args.push("--max-faces",String(maxTriangles));
  if (yawDegrees) args.push("--yaw",String(yawDegrees));
  await progress("Normalizing geometry and rendering in a separate Blender process", 25);
  const blender = report(await run(job,file,args,rig ? 600_000 : 180_000),"CODEARENA_EXPORT_REPORT");
  await inspectGlb(normalized);
  requireSafe((await stat(path.join(dir,"model.blend"))).size > 0 && (await stat(path.join(dir,"preview.png"))).size > 0,
    "OUTPUT_MISSING","Blender source or preview missing.");
  await progress("Compressing textures and encoding Meshopt", 70);
  const optimizerArgs = ["--max-old-space-size=1536",await inside(root,"scripts/assets/optimize-external.mjs"),
    normalized,final,"--texture-size="+textureSize];
  if (liteRatio) optimizerArgs.push("--lite-ratio="+liteRatio);
  const result = report(await run(job,process.execPath,optimizerArgs,180_000),"CODEARENA_OPTIMIZE_REPORT");
  signal.throwIfAborted();
  const checked = await inspectGlb(final);
  let lite = null;
  if (liteRatio) {
    const liteFile = path.join(dir,"runtime-lite.glb");
    requireSafe(result.lite && path.resolve(result.lite.output) === path.resolve(liteFile), "OUTPUT_MISSING", "Lite copy missing.");
    const liteChecked = await inspectGlb(liteFile);
    requireSafe(liteChecked.triangles === result.lite.after.triangles && liteChecked.triangles < checked.triangles, "VERIFY_FAILED", "Lite metrics did not match.");
    lite = { ratio: liteRatio, bytes: liteChecked.bytes, digest: liteChecked.digest, optimized: result.lite.after };
  }
  const data = manifest.parse({ settings, original: before.digest, digest: checked.digest, before: blender.before,
    optimized: result.after, size: blender.after.size, decimated: blender.decimated, version, lite,
    rig: rig ? { parts: blender.parts, probes: blender.probes } : null });
  requireSafe(checked.triangles === data.optimized.triangles && data.optimized.textures.every(t => Math.max(t.width,t.height) <= textureSize),
    "VERIFY_FAILED","Output metrics did not match.");
  await writeFile(path.join(dir,"job.json"),JSON.stringify(data),{flag:"wx"});
  await writeFile(pointer,JSON.stringify({jobId}),{flag:"wx"});
  return {jobId,...data};
}

export async function stage(job: Job,id: string,jobId: string) {
  const base = CACHE + "/jobs/" + z.string().uuid().parse(jobId);
  const data = manifest.parse(JSON.parse(await readFile(await inside(job.root,base+"/job.json"),"utf8")));
  requireSafe(data.settings.id === id, "WRONG_JOB", "This job belongs to another model.");
  return {jobId,...data};
}

export async function exportAsset(job: Job,id: string,jobId: string) {
  const {root} = job;
  const {entry,registry,output,publicPath,original,litePath,liteOutput} = await record(root,id);
  const data = await stage(job,id,jobId);
  const file = await inside(root,CACHE+"/jobs/"+jobId+"/runtime.glb");
  const check = await inspectGlb(file);
  requireSafe(check.digest === data.digest && (await inspectGlb(await inside(root,original))).digest === data.original &&
    check.triangles === data.optimized.triangles, "STALE","Source or staged geometry changed.");
  requireSafe(entry.status === "downloaded" && !entry.path && !existsSync(output) && !existsSync(liteOutput), "EXISTS","Refusing to overwrite an asset.");
  const liteFile = await inside(root,CACHE+"/jobs/"+jobId+"/runtime-lite.glb");
  if (data.lite) requireSafe((await inspectGlb(liteFile)).digest === data.lite.digest, "STALE","Lite copy changed.");
  await job.progress("Publishing verified GLB",90);
  job.signal.throwIfAborted();
  await directory(root,"public/assets/3d/external/"+entry.category);
  await copyFile(file,output,constants.COPYFILE_EXCL);
  if (data.lite) await copyFile(liteFile,liteOutput,constants.COPYFILE_EXCL);
  const optimized: Metrics = {
    bytes:check.bytes, triangles:check.triangles, materials:data.optimized.materials, primitives:data.optimized.primitives,
    textures:data.optimized.textures.map(t=>({width:t.width,height:t.height,format:t.mimeType})),size:data.size,decimated:data.decimated,
  };
  const lite = data.lite ? { path:litePath, bytes:data.lite.bytes, triangles:data.lite.optimized.triangles, ratio:data.lite.ratio,
    textures:data.lite.optimized.textures.map(t=>({width:t.width,height:t.height,format:t.mimeType})) } : null;
  Object.assign(entry,{ path:publicPath, modified:true, status:"optimized", optimized, lite, rig:data.rig, sha256:check.digest });
  await writeRegistry(root,registry);
  return {id,jobId,path:publicPath,optimized,lite};
}

export async function processAsset(job: Job, settings: Settings) {
  const stage = await optimize(job,settings);
  return exportAsset(job,settings.id,stage.jobId);
}

const districts = {
  "central-plaza": [-30,30,-30,30], tech:[30,130,-130,-30], learning:[-130,-30,-142,-30],
  competition:[-130,-30,30,130], company:[30,130,30,130], marketplace:[-16,16,30,130],
} as const;
export const placement = {
  id: assetId, district:z.enum(["central-plaza","tech","learning","competition","company","marketplace"]),
  x:z.number().finite(), z:z.number().finite(), y:z.number().min(-1).max(200).optional(),
  yaw:z.number().min(-Math.PI*2).max(Math.PI*2).default(0), scale:z.number().min(.01).max(10).default(1),
  solid:z.boolean().default(true),
};
const place = z.object(placement).strict();
export async function verify(job: Job, id: string) {
  const {entry,output,liteOutput} = await record(job.root,id);
  const metrics = await inspectGlb(output);
  if (entry.lite) requireSafe((await inspectGlb(liteOutput)).triangles === entry.lite.triangles, "VERIFY_FAILED","Lite GLB and registry disagree.");
  const digest = (entry as ExternalAssetEntry & {sha256?:string}).sha256;
  requireSafe(entry.path && metrics.bytes === entry.optimized?.bytes && metrics.triangles === entry.optimized.triangles &&
    (!digest || digest === metrics.digest) && (entry.status === "optimized" || entry.status === "integrated"), "VERIFY_FAILED","GLB and registry disagree.");
  const placements = JSON.parse(await readFile(await inside(job.root,PLACEMENTS),"utf8")).placements;
  const positions = placements.filter((p: {asset:string})=>p.asset === id);
  requireSafe(entry.status !== "integrated" || (positions.length && entry.usedIn.length), "CREDIT","Missing placement or credit status.");
  return {id,path:entry.path,status:entry.status,metrics,placements:positions,credited:entry.status==="integrated"};
}

/** An explicit review list, never a git add command. Keep the source GLB local. */
export async function prepareReview(job: Job, id: string) {
  const verified = await verify(job,id);
  requireSafe(verified.credited, "CREDIT", "Integrate and check the placement before preparing review.");
  const {entry,publicPath} = await record(job.root,id);
  const paths = [REGISTRY_PATH, PLACEMENTS, "assets-src/external/sketchfab/"+entry.source.uid+"/sketchfab.json", "public/"+publicPath,
    ...(entry.lite ? ["public/"+entry.lite.path] : [])];
  const files = await Promise.all(paths.map(async file => {
    const target = await inside(job.root,file);
    return {file,bytes:(await stat(target)).size};
  }));
  return {id, files, attribution:entry.attribution, measurements:verified.metrics, placements:verified.placements.length,
    checks:["npm run mcp:test","npm test","npm run typecheck","npm run lint","npm run build","git diff --check"],
    review:["Inspect metadata and both manifest diffs","Check runtime file storage policy","Verify /?debug and /credits",
      "Compare origin before proposing a draft PR","Obtain separate approval to commit or push"]};
}

export async function integrate(job: Job,input: z.infer<typeof place>) {
  const {id,...position} = place.parse(input);
  const {x,z,district} = position;
  const [west,east,north,south] = districts[district];
  requireSafe(x>=west && x<=east && z>=north && z<=south && (district!=="central-plaza" || Math.hypot(x,z)<=30),
    "BOUNDS","Anchor is outside the district.");
  const {entry,registry} = await record(job.root,id);
  await verify(job,id);
  const previous = await readFile(await inside(job.root,PLACEMENTS),"utf8");
  const next = JSON.parse(previous);
  requireSafe(Array.isArray(next.placements) && next.placements.length < 500, "PLACEMENTS","Invalid or full placement file.");
  requireSafe(!next.placements.some((p: {asset:string;x:number;z:number})=>p.asset===id && p.x===x && p.z===z),
    "DUPLICATE","Already placed at this anchor.");
  next.placements.push({asset:id,...position});
  entry.status="integrated";
  entry.usedIn=[...new Set([...entry.usedIn,"DeveloperCityScene/"+district])];
  job.signal.throwIfAborted();
  await publish(job.root,[registryChange(registry),{file:PLACEMENTS,previous,next}]);
  return { ...await verify(job,id), qa:["/","/credits","Check player clearance, shadow, profile LOD and mobile layout."] };
}
