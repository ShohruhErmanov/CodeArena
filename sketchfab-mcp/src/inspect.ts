import { readFile, readdir, stat } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { blenderVersion, childEnv, run, type Job } from "./job.js";
import { inside, PLACEMENTS, requireSafe } from "./workspace.js";
import { readRegistry } from "./registry.js";
import { inspectGlb } from "./pipeline.js";

export async function assets(job:Job) {
  const {assets} = await readRegistry(job.root);
  const placements = JSON.parse(await readFile(await inside(job.root,PLACEMENTS),"utf8")).placements;
  return {assets:assets.map(a=>({id:a.id, category:a.category, license:a.source.license.slug, status:a.status,
    triangles:a.optimized?.triangles,bytes:a.optimized?.bytes})), placements:placements.map((p:{asset:string;district:string;x:number;z:number})=>
      ({asset:p.asset,district:p.district,x:p.x,z:p.z}))};
}
export async function architecture(job: Job) {
  const read = async (file:string) => readFile(await inside(job.root,"src/features/world/"+file),"utf8");
  const scene = await read("scenes/DeveloperCityScene.tsx");
  const tech = JSON.parse(await read("config/tech-district.layout.json"));
  const buildings = [...(await read("config/buildings.ts")).matchAll(/^\s*id: "([\w-]+)"/gm)].map(m=>m[1]);
  const districts = Object.keys(JSON.parse(await read("config/district-settings.layout.json")).districts);
  const locations = [...buildings,...tech.buildings.map((b:{id:string})=>b.id)];
  return {districts,locations, hooks:["ExternalPlacements","DistrictSettings","Landmarks","SceneLighting"].filter(k=>scene.includes("<"+k)),
    qa:["/","/?debug","/credits"],placements:PLACEMENTS};
}
export async function project(job:Job) {
  const pkg = JSON.parse(await readFile(await inside(job.root,"package.json"),"utf8"));
  const paths=["src/pages/CreditsPage.tsx","src/three/loaders/external-assets.json",PLACEMENTS,"scripts/assets/optimize-external.mjs"];
  const files=await Promise.all(paths.map(async p=>({path:p,bytes:(await stat(await inside(job.root,p))).size})));
  return {name:pkg.name, node:process.version, files, scripts:["test","build","lint","typecheck","mcp:build","mcp:test"].filter(k=>pkg.scripts?.[k])};
}
export async function performance(job:Job) {
  const dir = "public/assets/3d/meridian";
  const files = (await readdir(await inside(job.root,dir))).filter(name=>name.endsWith(".glb"));
  const models = [];
  for (const name of files) models.push({name,...await inspectGlb(await inside(job.root,dir+"/"+name))});
  return {models,external:await assets(job),measurement:"Static export costs. For live calls and triangles use the Scene panel in /?debug."};
}

async function git(job:Job,...args:string[]) {
  return run(job,"git",["-c","core.fsmonitor=false","-c","credential.interactive=false","--no-optional-locks",...args],25_000);
}
const privateFile = /(^|[/\\\t])(?:\.env[^/]*|\.cache|.*(?:token|credential|secret|\.pem|\.pfx|\.key|\.sql|\.dump|\.part|\.sqlite|\.log|source\.glb)\b)/i;
function fileList(output:string, prefix:number) {
  const names = output.split("\0").filter(Boolean);
  const publicNames = names.filter(line=>!privateFile.test(line.slice(prefix)));
  return {files:publicNames.slice(0,200),total:names.length,redacted:names.length-publicNames.length};
}
export async function gitStatus(job:Job) {
  const head=await git(job,"rev-parse","HEAD");
  const branch=await git(job,"branch","--show-current");
  const changes=fileList(await git(job,"status","--porcelain=v1","-z","--no-renames","-uall"),3);
  return {head,branch,clean:!changes.total,changes};
}
export async function gitDiff(job:Job) {
  const diff = async (args:string[]) => fileList(await git(job,"diff","--no-ext-diff","--no-textconv","--no-renames","--numstat","-z",...args),0);
  return {unstaged:await diff([]),staged:await diff(["--cached"]),untracked:fileList(await git(job,"ls-files","--others","--exclude-standard","-z"),0)};
}
export async function sync(job:Job) {
  const {head,branch}=await gitStatus(job);
  const origin=await git(job,"remote","get-url","origin");
  const match=/^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?$/i.exec(origin);
  requireSafe(match && /^[\w./-]+$/.test(branch), "REMOTE","Expected a checked-out branch and a credential-free GitHub origin.");
  const refs=[...new Set([branch,"main"])];
  const lines=await git(job,"ls-remote","--heads","origin",...refs.map(b=>"refs/heads/"+b));
  const branches=[];
  for (const name of refs) {
    const remote=lines.split("\n").find(line=>line.trimEnd().endsWith("\trefs/heads/"+name))?.split("\t")[0];
    if (!remote) { branches.push({name,status:"missing"});continue; }
    requireSafe(/^[a-f0-9]{40,64}$/.test(remote),"REMOTE","Unexpected Git object ID.");
    try {
      const [behind,ahead]=(await git(job,"rev-list","--left-right","--count",remote+"...HEAD")).split(/\s+/).map(Number);
      branches.push({name,remote,ahead,behind,status:behind && ahead?"diverged":behind?"behind":ahead?"ahead":"identical"});
    } catch { job.signal.throwIfAborted(); branches.push({name,remote,status:"history unavailable locally"}); }
  }
  return {repository:match[1],head,branch,branches};
}

// mcp-for-blender 2.2.6 returns JSON followed by guidance, then a separate text table.
// Do not forward its file paths, user object names or free-form text.
export function bridgeInfo(statusText:string, sceneText:string) {
  const end = statusText.indexOf("\n}");
  const status = JSON.parse(end < 0 ? statusText : statusText.slice(0,end+2));
  const scene = /^Scene '[^\n]*' \| (empty|[\d A-Za-z_,]+) \| active /.exec(sceneText);
  const settings = /\| engine (\w+) \| frames (-?\d+)-(-?\d+) .*? \| (\d+x\d+) \| .*? \| unit scale ([\d.e+-]+)/.exec(sceneText);
  requireSafe(status.up_to_date === true && /^4\.5\.\d+(\s+LTS)?$/.test(status.blender_version) && scene && settings,
    "BRIDGE", "The Blender add-on or scene report is incompatible.");
  return {version:String(status.blender_version), scene:{objects:scene[1],engine:settings[1],
    frames:[Number(settings[2]), Number(settings[3])],resolution:settings[4],unitScale:Number(settings[5])}};
}

// The bridge is a separately installed trusted executable. Never dispatch arbitrary Blender Python.
export async function live(job:Job, inspect:boolean) {
  const command = process.env.CODEARENA_BLENDER_MCP;
  if (!command) return {connected:false,reason:"No live bridge configured."};
  requireSafe(path.isAbsolute(command) && /^mcp-for-blender(\.exe)?$/i.test(path.basename(command)), "BRIDGE","Check the installed Blender bridge path.");
  const client = new Client({name:"codearena-readonly",version:"1.0.0"});
  const transport=new StdioClientTransport({command,args:["--host","127.0.0.1","--port","9876"],stderr:"ignore",env:{...childEnv(),BLENDER_MCP_DISABLE_TELEMETRY:"1"},cwd:job.root});
  const timeout={signal:job.signal,timeout:12_000};
  try {
    await client.connect(transport,timeout);
    const call=async(name:string,args:Record<string,unknown>)=>{
      const r=await client.callTool({name,arguments:args},undefined,timeout);
      if (r.isError || !Array.isArray(r.content)) throw new Error();
      return String(r.content[0].text);
    };
    const status=await call("get_addon_status",{});
    if(!status.startsWith("{")) throw new Error();
    const scene=await call("get_scene_info",{fields:["settings"],limit:1});
    const info=bridgeInfo(status,scene);
    return {connected:true,version:info.version,scene:inspect?info.scene:undefined};
  } catch {
    job.signal.throwIfAborted();
    return {connected:false,reason:"No verified 4.5 add-on response on the configured bridge."};
  } finally { await client.close(); }
}
export async function blenderStatus(job:Job) {
  const [background,bridge]=await Promise.all([blenderVersion(job).then(b=>b.version,()=>null),live(job,false)]);
  return {headless:background,bridge,processing:"Isolated Blender background only"};
}
