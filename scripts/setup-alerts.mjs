// One-time interactive setup on the project owner's computer. No secret files.
import {spawnSync} from "node:child_process";
import {randomBytes} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {Writable} from "node:stream";
import {setTimeout as wait} from "node:timers/promises";
import webpush from "web-push";
import {Redis} from "@upstash/redis";

const site="https://cangosg.vercel.app";
const worker=site+"/api/departures";
const target=worker+"?tick=1";
const team="gpz1", project="cangosg";
const names=["UPSTASH_REDIS_REST_URL","UPSTASH_REDIS_REST_TOKEN","VAPID_PUBLIC_KEY","VAPID_PRIVATE_KEY","VAPID_SUBJECT","CRON_SECRET"];
function cli(args,input){
  // Only fixed command arguments. Config values travel on stdin.
  const windows=process.platform==="win32";
  const argv=["--offline","vercel",...args];
  const r=spawnSync(windows?"cmd.exe":"npx",windows?["/d","/c","npx",...argv]:argv,{encoding:"utf8",input,timeout:300000,windowsHide:true});
  const output=(r.stdout||"")+" "+(r.stderr||"");
  if(r.status!==0 || /Logged out\./i.test(output))throw Error(args[0]==="whoami"?"Sign in with "+(windows?"npx.cmd":"npx")+" vercel login, then retry.":"Vercel failed at "+args.slice(0,3).join(" ")+". Check project permissions and settings.");
  return input?"":output;
}
async function ask(label){
  if(!process.stdin.isTTY)throw Error("Run setup in an interactive terminal.");
  const silent=new Writable({write(chunk,enc,cb){cb();}});
  const rl=createInterface({input:process.stdin,output:silent,terminal:true});
  process.stdout.write(label+" (hidden) > ");
  try{
    const value=(await rl.question("")).trim();
    if(!value)throw Error("Missing input.");
    return value;
  }finally{rl.close();console.log();}
}
async function status(){
  const response=await fetch(worker,{signal:AbortSignal.timeout(10000),redirect:"error"});
  if(!response.ok)throw Error("Check the live departures endpoint.");
  return response.json();
}
async function main(){
  if((await status()).scheduled){console.log("The worker is already running. Use Send a test notification in CanGo.");return;}
  cli(["whoami"]);
  cli(["project","inspect",project,"--scope",team]);
  cli(["link","--yes","--scope",team,"--project",project]);
  const existing=cli(["env","ls","production","--scope",team]);
  const direct=names.slice(0,2).every(n=>existing.includes(n));
  const linked=direct || ["KV_REST_API_URL","KV_REST_API_TOKEN"].every(n=>existing.includes(n));
  if(names.slice(linked?2:0).some(n=>existing.includes(n)))
    throw Error("Existing settings detected. Follow docs/departure-alerts.md to finish the setup without replacing keys.");
  const values=[];
  if(linked){
    console.log("Production Redis settings detected. Only the scheduler connection is needed.");
  }else{
    console.log("Use a free Upstash Redis database and cron-job.org account. Inputs stay out of shell history.");
    const url=await ask("Upstash REST URL");
    if(!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url))throw Error("Use the HTTPS Upstash database REST URL.");
    const token=await ask("Upstash REST token");
    const redis=new Redis({url,token});
    if(await redis.ping().catch(()=>"")!=="PONG")throw Error("Upstash did not respond to PING.");
    values.push(url,token);
  }
  const apiKey=await ask("cron-job.org API key");
  async function cron(path="",method="GET",job){
    const r=await fetch("https://api.cron-job.org/jobs"+path,{
      method,headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json"},
      body:job?JSON.stringify({job}):undefined,redirect:"error",signal:AbortSignal.timeout(20000)
    });
    if(!r.ok)throw Error("Scheduler request failed ("+r.status+"). Check the cron-job.org console.");
    return method==="PATCH"?{}:r.json();
  }
  const {jobs}=await cron();
  if(!Array.isArray(jobs)||jobs.some(j=>j.url===target))throw Error("Check existing scheduler jobs before activating another worker.");
  const {publicKey,privateKey}=webpush.generateVAPIDKeys();
  const secret=randomBytes(32).toString("hex");
  values.push(publicKey,privateKey,site+"/",secret);
  console.log("Creating a disabled one-minute job and configuring the existing production project.");
  const {jobId}=await cron("","PUT",{url:target,title:"CanGo SG trip reminders",enabled:false,saveResponses:false,
    schedule:{timezone:"Asia/Singapore",hours:[-1],mdays:[-1],minutes:[-1],months:[-1],wdays:[-1]},
    extendedData:{headers:{Authorization:"Bearer "+secret}}});
  if(!Number.isInteger(jobId))throw Error("Could not confirm creation of the scheduler job.");
  console.log("Scheduler job "+jobId+" created.");
  for(const [i,name] of names.slice(linked?2:0).entries()){
    cli(["env","add",name,"production","--sensitive","--yes","--scope",team],values[i]);
    console.log(name+" configured.");
  }
  cli(["redeploy",site,"--target","production","--scope",team]);
  const ready=await status();
  if(!ready.journeys || ready.publicKey!==publicKey)throw Error("Check deployment and database settings. Scheduler left disabled.");
  await cron("/"+jobId,"PATCH",{enabled:true});
  console.log("Waiting for the scheduler heartbeat…");
  for(let i=0;i<15;i++){
    await wait(8000);
    if((await status()).scheduled){console.log("Worker active. Open Departure alerts and send a test notification.");return;}
  }
  throw Error("Heartbeat not confirmed. Check the scheduler history.");
}
main().catch(e=>{
  console.error(e.constructor===Error?e.message:"Setup stopped. Check the provider dashboards and docs/departure-alerts.md.");
  process.exitCode=1;
});