// Preview only the generated blender-smoke fixture, using the real R3F component and loaders.
import { createServer } from "vite";
import { realpath, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const project = path.resolve(import.meta.dirname,"../..");
const root = await realpath(process.argv[2]);
assert.equal(path.dirname(root),path.join(project,".cache"));
assert(/^local-qa-[a-zA-Z0-9]+$/.test(path.basename(root)));
const sample = JSON.parse(await readFile(path.join(root,"src/three/loaders/external-assets.json"),"utf8"));
assert.equal(sample.assets[0].id,"local-stool-111111");
const html = `<!doctype html><html><head><meta charset="utf-8"><title>CodeArena local asset QA</title>
<style>body{margin:0;background:#162537;color:white;font:16px system-ui}main{height:85vh}p{text-align:center}</style></head>
<body><main></main><p>Loading local fixture…</p><script type="module" src="/qa.jsx"></script></body></html>`;
const jsx = `import React from "react";
import {createRoot} from "react-dom/client";
import {Canvas,useFrame} from "@react-three/fiber";
import {ExternalPlacements} from "@/features/world/components/ExternalPlacements";
import {shippedExternalAssets} from "@/three/loaders/externalAssets";
function Monitor(){
  useFrame(({gl,scene})=>{
    const stats = gl.info.render;
    if (scene.getObjectByName("external-placements") && stats.calls) {
      document.querySelector("p").textContent = "CodeArena • " + shippedExternalAssets()[0].attribution +
        " • WebGL " + stats.calls + " calls, " + stats.triangles + " triangles";
    }
  });
  return null;
}
createRoot(document.querySelector("main")).render(<Canvas camera={{position:[1.1,1,1.6],fov:32}}
  onCreated={({camera})=>camera.lookAt(0,0.33,0)}>
  <hemisphereLight intensity={1.9} groundColor="#b3c9db"/><directionalLight position={[3,5,2]} intensity={2}/>
  <ExternalPlacements profile={{tier:"low",shadows:false}}/><Monitor/>
</Canvas>);`;
for(const [file,source] of [["index.html",html],["qa.jsx",jsx]]){
  const target=path.join(root,file);
  await writeFile(target,source,{flag:"wx"}).catch(async err=>{
    if(err.code!=="EEXIST" || await readFile(target,"utf8")!==source) throw err;
  });
}
const server = await createServer({
  root, configFile:false, envDir:false, cacheDir:path.join(root,".vite"),
  resolve:{alias:{"@":path.join(project,"src")},dedupe:["react","react-dom","three","@react-three/fiber"]},
  esbuild:{jsx:"automatic"},
  plugins:[{name:"local-fixture", enforce:"pre", resolveId(id){
    for(const file of ["src/three/loaders/external-assets.json","src/features/world/config/external-placements.json"]){
      if(id==="./"+path.basename(file)) return path.join(root,file).replaceAll("\\\\","/");
    }
  }}],
  server:{host:"127.0.0.1",port:5194,strictPort:true,fs:{allow:[root,path.join(project,"src"),path.join(project,"node_modules")]}},
});
await server.listen();
server.printUrls();
