// Live read-only smoke. No download links, model files or credentials are requested.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, "../..");
const cli = new Client({name:"codearena-smoke",version:"1"});
const env = {CODEARENA_ROOT: root};
if (process.env.CODEARENA_BLENDER_MCP) env.CODEARENA_BLENDER_MCP = process.env.CODEARENA_BLENDER_MCP;
const transport = new StdioClientTransport({ command:process.execPath, args:[path.join(root,"sketchfab-mcp/dist/index.js")],cwd:root,env });
const invoke = async (name,args={})=>{
  const response = await cli.callTool({name,arguments:args});
  if (response.isError) throw new Error(name + ": " + response.content[0].text.slice(0,180));
  return response.content[0].type==="image" ? {mime:response.content[0].mimeType,bytes:Buffer.from(response.content[0].data,"base64").length}
    : JSON.parse(response.content[0].text);
};
try {
  await cli.connect(transport);
  const {tools}=await cli.listTools();
  assert(cli.getInstructions());
  const inventory = new Set(tools.map(t=>t.name));
  for(const name of [
    "inspect_project","inspect_git","inspect_3d_architecture","inspect_assets","blender_status","inspect_blender_scene",
    "process_asset","optimize_model","export_glb","render_preview","integrate_asset","verify_asset","get_performance_report",
    "git_status","git_diff","git_sync_status","prepare_review"
  ]) assert(inventory.has("codearena_"+name),name);
  for(const name of ["auth_status","search_models","get_model_details","get_model_preview","get_model_license",
    "check_download_permission","download_model","get_author_info","request_download"]) assert(inventory.has("sketchfab_"+name),name);
  console.log("Initialized",cli.getServerVersion().name,tools.length);
  assert(tools.every(t=>t.inputSchema.type==="object"));
  if (process.argv.includes("--init")) console.log(tools.map(t=>t.name).join(" "));
  else {
    console.log("project",(await invoke("codearena_inspect_project")).name);
    const map=await invoke("codearena_inspect_3d_architecture");
    console.log("city",map.districts.length,map.locations.length,map.hooks);
    assert.equal(map.locations.length,8);
    assert.equal(map.districts.length,6);
    const status=await invoke("codearena_git_status");
    console.log(status.head,status.branch,status.changes.total);
    console.log("diff",(await invoke("codearena_git_diff")).unstaged.total);
    const auth=await invoke("sketchfab_auth_status");
    console.log("auth",auth.kind);
    if (process.argv.includes("--network")) {
      const page=await invoke("sketchfab_search_models",{query:"office chair",count:8});
      console.log("matches",page.searched,"shortlisted",page.selected.length);
      const {uid}=page.selected[0]??page.rejected[0];
      const {model}=await invoke("sketchfab_get_model_details",{uid});
      const image=await invoke("sketchfab_get_model_preview",{uid});
      assert(image.bytes>0);
      console.log("preview",image.mime,image.bytes);
      const license=await invoke("sketchfab_get_model_license",{uid});
      console.log("license",license.license.slug,license.allowed);
      console.log("permission",(await invoke("sketchfab_check_download_permission",{uid})).eligibility.eligible);
      assert((await invoke("sketchfab_get_author_info",{username:model.author.username})).username);
      console.log("sync",(await invoke("codearena_git_sync_status")).branches);
    }
    const blender=await invoke("codearena_blender_status");
    console.log("blender",blender.headless,blender.bridge.connected);
    console.log("static models",(await invoke("codearena_get_performance_report")).models.length);
  }
} finally { await cli.close(); }
