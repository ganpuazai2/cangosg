import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from "node:fs";
import webpush from "web-push";
import {manage,delivery,processDue} from "../api/_departures.js";

const dir=new URL("../.local-push/",import.meta.url);
mkdirSync(dir,{recursive:true,mode:0o700});
const file=new URL("preview.json",dir);
const data=existsSync(file)?JSON.parse(readFileSync(file,"utf8")):{keys:webpush.generateVAPIDKeys(),jobs:{}};
function persist(){
  const temp=new URL("preview.tmp",dir);
  writeFileSync(temp,JSON.stringify(data),{mode:0o600});
  renameSync(temp,file);
}
if(!existsSync(file))persist();
const locks=new Set();
const local={
  get:id=>data.jobs[id],
  due:now=>Object.keys(data.jobs).filter(id=>data.jobs[id].due<=now),
  set(id,job){if(job)data.jobs[id]={...job,version:crypto.randomUUID()};else delete data.jobs[id];persist();},
  async lock(id,fn){
    if(locks.has(id))return false;
    locks.add(id);
    try{await fn();return true;}finally{locks.delete(id);}
  }
};
const notify=delivery({...data.keys,subject:"https://cangosg.vercel.app/"});
const tick=()=>processDue(local,async stop=>{
  const r=await fetch("https://cangosg.vercel.app/api/arrivals?stop="+stop,{signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw new Error("Arrivals unavailable");
  return r.json();
},notify).catch(()=>{});
setInterval(tick,25000).unref();
export async function previewPush(req,res){
  const send=(status,body)=>res.writeHead(status,{"content-type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(body));
  if(req.method==="GET")return send(200,{publicKey:data.keys.publicKey,local:true,journeys:true});
  if(req.method!=="POST" || req.headers.origin!=="http://127.0.0.1:8745" || !req.headers["content-type"]?.startsWith("application/json"))return send(403,{});
  try{
    let body="";
    for await(const chunk of req){body+=chunk;if(body.length>8192)return send(413,{});}
    const [status,result]=await manage(local,JSON.parse(body));
    send(status,result);
    if(status===200 && result.active)tick();
  }catch{send(400,{error:"Couldn't update this alert."});}
}
