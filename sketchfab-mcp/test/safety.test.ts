import { link, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it, expect, vi } from "vitest";
import { SketchfabApi, type SketchfabModel } from "../src/api.js";
import { approve, consume } from "../src/approval.js";
import { loadConfig } from "../src/config.js";
import { bounded, mediaUrl } from "../src/http.js";
import { bridgeInfo } from "../src/inspect.js";
import { run } from "../src/job.js";
import { inspectGlb } from "../src/pipeline.js";
import { readRegistry, REGISTRY_PATH, writeRegistry } from "../src/registry.js";
import { exclusive, inside, projectRoot } from "../src/workspace.js";

const fixture = () => mkdtemp(path.join(tmpdir(), "codearena-mcp-"));
const sample = {
  uid: "a".repeat(32), name:"Local", user:{username:"local"}, license:{slug:"by"}, isDownloadable:true,
} as SketchfabModel;

describe("local trust boundary", () => {
  it("requires an explicit root and rejects traversal, devices, streams and hard links", async () => {
    await expect(projectRoot(undefined)).rejects.toMatchObject({code:"ROOT_REQUIRED"});
    const root = await fixture();
    for (const file of ["../other","/abs","D:/asset","a/b:stream","con.txt","a\\b","a//b",".",".."]) {
      await expect(inside(root,file)).rejects.toMatchObject({code:"UNSAFE_PATH"});
    }
    await writeFile(path.join(root,"a"),"file");
    await link(path.join(root,"a"),path.join(root,"b"));
    await expect(inside(root,"b")).rejects.toMatchObject({code:"UNSAFE_PATH"});
    expect(()=>loadConfig({CODEARENA_ROOT:root,SKETCHFAB_TOKEN_FILE:path.join(root,"oauth.json")})).toThrow();
  });

  it("rejects a competing writer, releases the lease on failure", async () => {
    const root = await fixture();
    await expect(exclusive(root,"first",async()=>{
      await expect(exclusive(root,"second",async()=>1)).rejects.toMatchObject({code:"BUSY"});
      throw Error("stop");
    })).rejects.toThrow("stop");
    expect(await exclusive(root,"third",async()=>3)).toBe(3);
  });

  it("preserves newer registry edits and fails closed on corrupt JSON", async () => {
    const root = await fixture();
    const file = path.join(root,REGISTRY_PATH);
    await mkdir(path.dirname(file),{recursive:true});
    await writeFile(file,'{"assets":[]}');
    const old = await readRegistry(root);
    await writeFile(file,"{");
    await expect(readRegistry(root)).rejects.toThrow();
    await expect(writeRegistry(root,old)).rejects.toMatchObject({code:"STALE"});
    expect(await readFile(file,"utf8")).toBe("{");
  });

  it("cancels and times out child processes", async () => {
    const root = await fixture();
    const ctrl = new AbortController();
    const job = {root,signal:ctrl.signal,progress:async()=>{}};
    const child = () => run(job,process.execPath,["-e","setTimeout(()=>{},5000)"],80);
    await expect(child()).rejects.toMatchObject({name:"TimeoutError"});
    const pending=child();
    ctrl.abort();
    await expect(pending).rejects.toMatchObject({name:"AbortError"});
  });

  it("extracts only safe settings from Blender 2.2.6 output", () => {
    const status = JSON.stringify({up_to_date:true,blender_version:"4.5.10 LTS"},null,2)+"\nGuidance";
    const scene = "Scene 'My work' | 2 MESH | active none | selected none | mode OBJECT\n"+
      "private.blend | engine CYCLES | frames 1-250 (now 1) at 24 fps | 720x480 | camera none | HDRI none | unit scale 1.0";
    expect(bridgeInfo(status,scene).scene).toEqual({objects:"2 MESH",engine:"CYCLES",frames:[1,250],resolution:"720x480",unitScale:1});
    expect(()=>bridgeInfo(status,"Error getting scene info")).toThrow();
  });

  it("blocks external resources before importing a GLB", async () => {
    const json = Buffer.from('{"images":[{"uri":"../external.png"}]}');
    const bytes = Buffer.alloc(20+json.length);
    bytes.write("glTF"); bytes.writeUInt32LE(2,4); bytes.writeUInt32LE(bytes.length,8);
    bytes.writeUInt32LE(json.length,12); bytes.write("JSON",16); json.copy(bytes,20);
    const file = path.join(await fixture(),"model.glb");
    await writeFile(file,bytes);
    await expect(inspectGlb(file)).rejects.toMatchObject({code:"EXTERNAL_URI"});
  });
});

describe("Sketchfab controls", () => {
  it("binds single-use grants to model, licence, price and category",async()=>{
    const root = await fixture();
    await approve(root,sample,"props");
    for (const diff of [{uid:"b".repeat(32)}, {license:{slug:"by-sa",label:"SA"}}, {price:3}]) {
      await expect(consume(root,{...sample,...diff},"props")).rejects.toMatchObject({code:"APPROVAL_REQUIRED"});
    }
    await expect(consume(root,sample,"buildings")).rejects.toMatchObject({code:"APPROVAL_REQUIRED"});
    await consume(root,sample,"props");
    await expect(consume(root,sample,"props")).rejects.toMatchObject({code:"APPROVAL_REQUIRED"});
  });

  it("expires approvals after 15 minutes",async()=>{
    const root = await fixture();
    const now = vi.spyOn(Date,"now").mockReturnValueOnce(1000).mockReturnValue(901001);
    try {
      await approve(root,sample,"props");
      await expect(consume(root,sample,"props")).rejects.toMatchObject({code:"APPROVAL_EXPIRED"});
    } finally { now.mockRestore(); }
  });

  it("accepts only bounded HTTPS media from the provider",async()=>{
    for (const url of ["https://localhost/x","https://sketchfab.com.evil.invalid","file:///tmp/x","https://a@sketchfab.com/","http://sketchfab.com/"]) {
      expect(()=>mediaUrl(url)).toThrow();
    }
    await expect(bounded(new Response("long"),3)).rejects.toMatchObject({code:"TOO_LARGE"});
  });

  it("supplements missing detail archives only for a matching UID and licence",async()=>{
    const archives = {glb:{size:4096}};
    for (const hit of [sample,{...sample,uid:"b".repeat(32)},{...sample,license:{slug:"by-nc"}}]) {
      const api = new SketchfabApi({fetchImpl:async url=>Response.json(String(url).includes("/search?")
        ? {results:[{...hit,archives}]} : sample)});
      expect((await api.getModel(sample.uid)).archives).toEqual(hit===sample?archives:undefined);
    }
  });
});
