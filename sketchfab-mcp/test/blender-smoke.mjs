// End-to-end smoke on generated geometry. No requests to Sketchfab or live Blender.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Document, NodeIO } from "@gltf-transform/core";
import { CylinderGeometry } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mkdir, mkdtemp, copyFile, writeFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

const project = path.resolve(import.meta.dirname, "../..");
await mkdir(path.join(project, ".cache"), { recursive: true });
const root = await mkdtemp(path.join(project, ".cache/local-qa-"));
console.log("Fixture", root);
const uid = "1".repeat(32), id = "local-stool-111111";
const file = "assets-src/external/sketchfab/" + uid + "/source.glb";
const registry = "src/three/loaders/external-assets.json";
const placements = "src/features/world/config/external-placements.json";
async function dest(rel) {
  const target = path.join(root, rel);
  await mkdir(path.dirname(target), { recursive:true });
  return target;
}
for (const f of ["package.json","scripts/blender/import_external.py","scripts/blender/lib/ca_lib.py",
  "scripts/assets/optimize-external.mjs","scripts/assets/protected-assets.mjs",
  "src/three/materials/library.json","src/three/lighting/atmosphere.json"]) {
  await copyFile(path.join(project,f),await dest(f));
}
const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
for (const [radius,height,y,color] of [
  [0.28,0.05,0.025,[0.05,0.1,0.15,1]], [0.045,0.52,0.31,[0.12,0.16,0.22,1]], [0.3,0.09,0.615,[0.04,0.55,0.64,1]]
]) {
  const geo = new CylinderGeometry(radius,radius,height,64).translate(0,y,0);
  const attr = (array,type) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const prim = doc.createPrimitive().setIndices(attr(geo.index.array,"SCALAR"))
    .setAttribute("POSITION",attr(geo.attributes.position.array,"VEC3"))
    .setAttribute("NORMAL",attr(geo.attributes.normal.array,"VEC3"))
    .setMaterial(doc.createMaterial().setBaseColorFactor(color).setMetallicFactor(0.08).setRoughnessFactor(0.45));
  scene.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)));
}
const source = await dest(file);
await new NodeIO().write(source,doc);
await writeFile(await dest(path.posix.dirname(file)+"/sketchfab.json"),JSON.stringify({uid,synthetic:true}));
const entry = {
  id, name:"Synthetic stool", category:"furniture", status:"downloaded", path:null, optimized:null, usedIn:[],
  original:{file,bytes:(await stat(source)).size,format:"glb",triangles:768,textures:{count:0,maxResolution:null}},
  source:{uid,platform:"sketchfab",title:"Synthetic stool",url:"https://sketchfab.com/3d-models/"+uid,
    license:{slug:"cc0",label:"CC0",url:null,requirements:null},retrievedAt:new Date().toISOString(),
    author:{username:"local",displayName:"Local QA",profileUrl:"https://sketchfab.com/local"}},
  attribution:"Local QA, synthetic test only", modified:false,
};
await writeFile(await dest(registry),JSON.stringify({assets:[entry]}));
await writeFile(await dest(placements),JSON.stringify({placements:[]}));
const cli = new Client({name:"codearena-blender-test",version:"1"});
const transport = new StdioClientTransport({command:process.execPath,args:[path.join(project,"sketchfab-mcp/dist/index.js")],
  cwd:root,env:{CODEARENA_ROOT:root,...(process.env.BLENDER_PATH && {BLENDER_PATH:process.env.BLENDER_PATH})}});
const invoke = async (tool,args,expectedError) => {
  const result = await cli.callTool({name:"codearena_"+tool,arguments:args},undefined,
    {timeout:320000,onprogress:({message})=>{if(message!=="Complete")console.log(message)}});
  if(result.content[0].type==="image") return Buffer.from(result.content[0].data,"base64");
  const data = JSON.parse(result.content[0].text);
  if(expectedError){ assert.equal(data.error.code,expectedError); return; }
  if(result.isError) throw Error(tool+" "+JSON.stringify(data.error));
  return data;
};
try {
  await cli.connect(transport);
  const settings={id,heightMeters:0.66,maxTriangles:600,textureSize:512};
  const {jobId}=await invoke("optimize_model",settings);
  assert.equal((await invoke("optimize_model",settings)).jobId,jobId);
  const job={id,jobId};
  const details=await invoke("inspect_blender_scene",{job});
  assert(Math.abs(details.size.height-0.66)<0.01);
  const preview=await invoke("render_preview",job);
  assert(preview.length>1000);
  console.log("Preview",path.join(root,".cache/codearena-mcp/jobs",jobId,"preview.png"));
  const out=await invoke("export_glb",job);
  await invoke("export_glb",job,"EXISTS");
  const bytes=await readFile(path.join(root,"public",out.path));
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,"");
  assert(gltf.scene.children.length);
  const position={id,district:"central-plaza",x:0,z:0,solid:false};
  await invoke("integrate_asset",{...position,x:300},"BOUNDS");
  await invoke("integrate_asset",position);
  await invoke("integrate_asset",position,"DUPLICATE");
  const report=await invoke("verify_asset",{id});
  const review=await invoke("prepare_review",{id});
  assert.equal(review.files.length,4);
  assert(!review.files.some(({file})=>file.includes("source.glb")));
  assert(report.credited && report.placements.length===1);
  assert.equal(JSON.parse(await readFile(path.join(root,registry),"utf8")).assets[0].usedIn.length,1);
  console.log(details.version,details.before,report.metrics,"GLTFLoader, placement, credits and duplicate guards passed");
} finally {await cli.close()}
