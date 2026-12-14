import {validStops,schedule,journeyNotice} from "../public/journey.mjs";
import webpush from "web-push";
import {Redis} from "@upstash/redis";
import {createHash,randomUUID} from "node:crypto";
import {assess,weekdayStart} from "../public/departure.mjs";

const queue="cango:due";
const key=id=>"cango:alert:"+id;
const lifetime=60*60000;
export function redisConfig(env){
  if(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN)
    return {url:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN};
  if(env.KV_REST_API_URL && env.KV_REST_API_TOKEN)
    return {url:env.KV_REST_API_URL,token:env.KV_REST_API_TOKEN};
  return null;
}
export function remoteStore(db=new Redis(redisConfig(process.env))){
  return {
    heartbeat:()=>db.set("cango:worker:last",Date.now(),{ex:180}),
    running:async()=>Boolean(await db.get("cango:worker:last")),
    get:id=>db.get(key(id)),
    due:now=>db.zrange(queue,0,now,{byScore:true,offset:0,count:300}),
    async batch(ids){
      const [history,...jobs]=await db.mget("cango:predictions",...ids.map(key));
      return jobs.map((job,i)=>{
        const item=history?.[ids[i]];
        return job && item && item.version===job.version ? {...job,target:item.target} : job;
      });
    },
    async checkpoint(items,now){
      if(!items.length)return;
      const predictions=Object.fromEntries(items.map(({id,target,version})=>[id,{target,version}]));
      await db.set("cango:predictions",predictions,{ex:180});
      // Move read-only items behind any backlog. Do not revive cancelled jobs.
      const scores=items.map(({id})=>({score:now+20000,member:id}));
      await db.zadd(queue,{xx:true,gt:true},...scores);
    },
    async set(id,job){
      if(!job) return db.multi().del(key(id)).zrem(queue,id).exec();
      return db.multi().set(key(id),{...job,version:randomUUID()},{ex:job.stops?Math.max(60,Math.ceil((job.end-Date.now())/1000)+60):job.clock?35*86400:7200}).zadd(queue,{score:job.due,member:id}).exec();
    },
    async lock(id,fn){
      const k=key(id)+":lock", token=randomUUID();
      if(!await db.set(k,token,{nx:true,ex:40}))return false;
      try {await fn();return true;}
      finally {await db.eval("if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) end return 0",[k],[token]);}
    }
  };
}

export function validateSubscription(sub){
  try {
    const u=new URL(sub.endpoint);
    const ok=["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com","push.services.mozilla.com"].includes(u.hostname)
      || u.hostname.endsWith(".notify.windows.com") || u.hostname.endsWith(".push.apple.com");
    return ok && u.protocol==="https:" && !u.username && !u.password && !u.port && sub.endpoint.length<2048
      && /^[A-Za-z0-9_-]{87}$/.test(sub.keys.p256dh) && /^[A-Za-z0-9_-]{22}$/.test(sub.keys.auth);
  }catch{return false;}
}

export function delivery(keys){
  return (sub,message)=>webpush.sendNotification(sub,JSON.stringify(message),{
    TTL:message.journey?Math.max(1,Math.min(75,Math.floor((message.expires-Date.now())/1000))):75,urgency:"high",timeout:6500,vapidDetails:keys
  });
}

export async function manage(store,body,now=Date.now()){
  const {device,action,subscription,stop,service,walk,margin,clock}=body;
  if(!/^[a-f0-9]{64}$/.test(device||""))return [400,{error:"Invalid device"}];
  const id=createHash("sha256").update(device).digest("hex");
  if(["journey","journeyStatus","journeyCancel","journeyAdvance"].includes(action)){
    const rid=id+":ride";
    const status=job=>job?.end>now?{active:true,end:job.end,ref:job.ref,stops:job.stops.filter(s=>s.at>now)}:{active:false};
    if(action==="journeyStatus")return [200,status(await store.get(rid))];
    if(action==="journey" && (!validateSubscription(subscription)||!validStops(body.stops,now)))
      return [400,{error:"Invalid journey or push subscription"}];
    let current;
    const ok=await store.lock(rid,async()=>{
      let job=await store.get(rid);
      if(action==="journey"){
        const stops=body.stops.map(({i,at,stop,line})=>({i,at,stop,line}));
        job={subscription,lang:["zh-Hans","ms","ta"].includes(body.lang)?body.lang:"en",ref:randomUUID(),...schedule(stops,now)};
        await store.set(rid,job);
      }else if(job && job.ref===body.ref){
        const rest=action==="journeyAdvance"?job.stops.filter(s=>s.i>=body.index && s.at>now):[];
        job=rest.length?{...job,...schedule(rest,now)}:null;
        await store.set(rid,job);
      }
      current=status(job);
    });
    return ok?[200,current]:[409,{error:"Please retry"}];
  }
  if(action==="test"){
    if(!validateSubscription(subscription))return [400,{error:"Push subscription required"}];
    const testId=id+":test";
    const ok=await store.lock(testId,async()=>{
      const pending=await store.get(testId);
      if(!pending || pending.end<=now)await store.set(testId,{subscription,test:true,due:now+8000,end:now+120000});
    });
    return ok?[200,{queued:true}]:[409,{error:"Please retry"}];
  }
  if(action==="status"){
    const job=await store.get(id);
    if(!job || (!job.clock && job.end<=now)) return [200,{active:false}];
    return [200,{active:true,stop:job.stop,service:job.service,clock:job.clock,walk:job.walk,margin:job.margin,end:job.end}];
  }
  if(action==="cancel")return await store.lock(id,()=>store.set(id,null))?[200,{active:false}]:[409,{error:"Please retry"}];
  if(action!=="save" || !validateSubscription(subscription) || typeof stop!=="string" || !/^\d{5}$/.test(stop) ||
    typeof service!=="string" || !/^[a-z0-9]{1,8}$/i.test(service) || !Number.isInteger(walk) || walk<0 || walk>30 ||
    ![1,3,5].includes(margin) || (clock!==null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)))
    return [400,{error:"Check the service, time and push subscription."}];
  const due=clock?weekdayStart(clock,now):now;
  const job={subscription,stop,service,walk,margin,clock,due,end:due+lifetime};
  if(!await store.lock(id,()=>store.set(id,job))) return [409,{error:"Please retry"}];
  return [200,{active:true,stop,service,walk,margin,clock,end:job.end}];
}

export async function processDue(store,arrivals,notify,now=Date.now()){
  const ids=await store.due(now);
  if(!ids.length)return {checked:0,sent:0,failed:0};
  const feeds=new Map(), unchanged=[];
  const jobs=store.batch?await store.batch(ids):await Promise.all(ids.map(id=>store.get(id)));
  let sent=0,failed=0;
  async function run(index){
    const id=ids[index], snapshot=jobs[index];
    if(snapshot && snapshot.due>now)return;
    let result;
    if(snapshot && snapshot.end>now && !snapshot.test && !snapshot.stops){
      if(!feeds.has(snapshot.stop))feeds.set(snapshot.stop,arrivals(snapshot.stop));
      const data=await feeds.get(snapshot.stop);
      result=assess(snapshot,data,now);
      if(store.checkpoint && !result?.message){
        unchanged.push({id,version:snapshot.version,target:result?.patch.target ?? snapshot.target});
        return;
      }
    }
    // Lock and recheck only when changing a subscription or sending a push.
    await store.lock(id,async()=>{
      const job=await store.get(id);
      if(!job)return store.set(id,null);
      if(!snapshot || job.version!==snapshot.version || job.due!==snapshot.due || job.due>now)return;
      const finish=()=>{
        if(!job.clock)return store.set(id,null);
        const due=weekdayStart(job.clock,now);
        const {subscription,stop,service,walk,margin,clock}=job;
        return store.set(id,{subscription,stop,service,walk,margin,clock,due,end:due+lifetime});
      };
      if(job.end<=now)return finish();
      if(job.stops){
        const message=journeyNotice(job.stops,job.lang,now);
        if(message){
          try{
            await notify(job.subscription,message);
            sent++;
          }catch(e){
            if([404,410].includes(e.statusCode))return store.set(id,null);
            throw e;
          }
        }
        const rest=job.stops.filter(s=>s.at>now+120000);
        return store.set(id,rest.length?{...job,...schedule(rest,now)}:null);
      }
      if(job.test)result={patch:{done:true},message:{test:true,title:"CanGo SG · Test alert",body:"Background delivery works on this device. Tap to return to CanGo."}};
      if(result?.message){
        try{
          const {stop,service,walk,margin}=job;
          await notify(job.subscription,{...result.message,stop,service,walk,margin,expires:now+75000});
          sent++;
        }catch(e){
          if([404,410].includes(e.statusCode))return store.set(id,null);
          throw e;
        }
      }
      if(result?.patch.done)return finish();
      await store.set(id,{...job,...result?.patch,due:now+20000});
    });
  }
  const pending=ids.map((_,i)=>i);
  await Promise.all(Array.from({length:Math.min(16,pending.length)},async()=>{
    while(pending.length)try{await run(pending.shift());}catch{failed++;}
  }));
  if(store.checkpoint)await store.checkpoint(unchanged,now);
  return {checked:ids.length,sent,failed};
}
