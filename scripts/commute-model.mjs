// Deterministic demand model. No live network calls, real devices or billing data.
import {processDue,manage,remoteStore} from "../api/_departures.js";
import assert from "node:assert/strict";

const riders=200, weekdays=22, start=Date.UTC(2026,11,14,0);
async function simulate(minutes,spread){
  const kv=new Map(),queue=new Map();
  let commands=0,lookups=0,alerts=0,highest=0;
  // Charge MULTI/EXEC as two extra commands and allow two inner
  // commands for the lock-release script in addition to EVAL itself.
  const db={
    get(k){commands++;return kv.get(k);},
    mget(...keys){commands++;return keys.map(k=>kv.get(k));},
    set(k,v,opts){commands++;if(opts?.nx && kv.has(k))return false;kv.set(k,v);return this;},
    zrange(q,min,max,opts){commands++;return [...queue.keys()].filter(k=>queue.get(k)<=max).slice(0,opts.count);},
    zadd(q,...scores){commands++;for(const x of scores)if(x.member)queue.set(x.member,x.score);return this;},
    zrem(q,id){commands++;queue.delete(id);return this;},
    del(k){commands++;kv.delete(k);return this;},
    multi(){commands++;return this;},exec(){commands++;},
    eval(_,keys){commands+=3;kv.delete(keys[0]);}
  };
  const store=remoteStore(db);
  // Each slot has its own service at a stop shared by at most four riders.
  const groups=new Map();
  const ids=Array.from({length:riders},(_,i)=>i.toString(16).padStart(64,"0"));
  const peak=spread+minutes;
  for(let t=0;t<peak;t++){
    const now=start+t*60000;
    await store.heartbeat();
    for(let i=0;i<riders;i++){
      const device=ids[i],offset=i%spread;
      if(t===offset){
        const stop=String(50000+Math.floor(i/4)),service=String(i+1);
        if(!groups.has(stop))groups.set(stop,[]);
        groups.get(stop).push({service,next:[{live:true,at:now+(minutes+5)*60000}]});
        const subscription={endpoint:"https://fcm.googleapis.com/test-only",keys:{auth:"x".repeat(22),p256dh:"y".repeat(87)}};
        await store.running(); // config
        await manage(store,{device,action:"status"},now);
        await store.running(); // save
        await manage(store,{device,action:"save",subscription,stop,service,walk:4,margin:1,clock:null},now);
      }
      if(t>offset && t<=offset+2)await manage(store,{device,action:"status"},now);
    }
    const stats=await processDue(store,async stop=>{lookups++;return {ts:now,services:groups.get(stop)};},async()=>alerts++,now);
    assert.equal(stats.failed,0);highest=Math.max(highest,stats.checked);
  }
  assert.equal(alerts,400);
  assert.equal(queue.size,0);
  const trips=weekdays*2;
  return {minutes,spread,peak:highest,alerts:alerts*trips,redisCommands:commands*trips+(43200-trips*peak)*2,
    feedRequests:lookups*trips,invocationsBeforeGeneralUse:43200+trips*(lookups+riders*5)};
}
for(const duration of [5,15,30])for(const slots of [1,60])console.log(JSON.stringify(await simulate(duration,slots)));
