import {remoteStore,manage,delivery,processDue} from "./_departures.js";
import {limited,send} from "./_lib.js";
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  const env=process.env;
  const keys={publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY,subject:env.VAPID_SUBJECT};
  const ready=Object.values(keys).every(Boolean) && env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN && env.CRON_SECRET;
  if(!ready && req.method==="GET" && req.query.tick!=="1")return send(res,200,{scheduled:false});
  if(!ready)return send(res,503,{error:"Background delivery is not configured."});
  const store=remoteStore();
  try {
    if(req.method==="GET" && (req.query.tick==="1" || req.headers.authorization)){
      if(req.headers.authorization!=="Bearer "+env.CRON_SECRET)return send(res,401,{error:"Unauthorized"});
      const feed=async stop=>{
        const r=await fetch("https://cangosg.vercel.app/api/arrivals?stop="+stop,{signal:AbortSignal.timeout(7000)});
        if(!r.ok)throw new Error("Feed unavailable");
        return r.json();
      };
      await store.heartbeat();
      return send(res,200,await processDue(store,feed,delivery(keys)));
    }
    if(limited(req,res,24))return;
    if(req.method==="GET")return send(res,200,{journeys:true,publicKey:keys.publicKey,scheduled:await store.running()});
    if(req.method!=="POST" || !req.headers["content-type"]?.startsWith("application/json"))return send(res,400,{error:"JSON required"});
    if(["save","test","journey"].includes(req.body?.action) && !await store.running())return send(res,503,{error:"Scheduler unavailable"});
    const [status,body]=await manage(store,req.body||{});
    send(res,status,body);
  }catch{send(res,503,{error:"Alerts temporarily unavailable."});}
}