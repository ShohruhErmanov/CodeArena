// Exercise this installation's Codex host using a temporary thread. No model turn, UI changes or project edits.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import path from "node:path";
import assert from "node:assert/strict";

const cwd = path.resolve(import.meta.dirname,"../..");
const server = "codearena-sketchfab";
const host = spawn(process.platform==="win32" ? "codex.exe" : "codex",["app-server"],{
  cwd,stdio:["pipe","pipe","ignore"],windowsHide:true,shell:false,
});
const send = (method,params,id)=>host.stdin.write(JSON.stringify({jsonrpc:"2.0",method,params,id})+"\n");
const timeout = setTimeout(()=>{host.kill();process.exitCode=1;console.error("Discovery timed out")},60000);
host.once("exit",()=>clearTimeout(timeout));
let threadId, done=false;
try{
  send("initialize",{clientInfo:{name:"codearena_check",version:"1.0.0"},capabilities:{experimentalApi:true}},1);
  for await(const line of createInterface({input:host.stdout})){
    const r=JSON.parse(line);
    if(r.error) throw Error("Host request failed: "+r.error.code);
    if(r.id===1){
      send("initialized",{});
      send("thread/start",{cwd,ephemeral:true},2);
    }else if(r.id===2){
      threadId=r.result.thread.id;
      send("mcpServerStatus/list",{threadId,serverName:server,detail:"full"},3);
    }else if(r.id===3){
      const entry=r.result.data.find(m=>m.name===server);
      assert(entry?.tools?.codearena_prepare_review && entry.tools.sketchfab_search_models);
      console.log("Discovered",server,Object.keys(entry.tools).length,"tools");
      send("mcpServer/tool/call",{threadId,server,tool:"codearena_inspect_project",arguments:{}},4);
    }else if(r.id===4){
      assert(!r.result.isError && JSON.parse(r.result.content[0].text).name==="codearena");
      console.log("Host project inspection passed");
      done=true;
      break;
    }
  }
  assert(done);
}finally{host.stdin.end()}
