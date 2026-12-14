// One decision per observation. No location or boarding inference is required.
const minute=60000;
export function assess(job, data, now) {
  if (!data || data._stale || !Number.isFinite(data.ts) || now-data.ts>=minute || data.ts>now+5000) return null;
  const times=(data.services?.find(s=>s.service===job.service)?.next || [])
    .filter(b=>b.live && Number.isFinite(b.at) && b.at>now).map(b=>b.at).sort((a,b)=>a-b);
  if(!times.length) return null;
  const walk=job.walk*minute, reserve=job.margin*minute;
  const reachable=times.filter(t=>t>=now+walk);
  // The first poll can happen shortly after the departure threshold.
  const first=reachable.find(t=>t>=now+walk+reserve);
  const near=reachable.filter(t=>Math.abs(job.target-t)<=2*minute).sort((a,b)=>Math.abs(a-job.target)-Math.abs(b-job.target))[0];
  const at=near || (!job.target && reachable[0]>=now+walk+reserve-minute ? reachable[0] : first);
  if(!at) return null;
  const leave=at-walk-reserve;
  const remaining=leave-now;
  const time=t=>new Date(t).toLocaleTimeString("en-GB",{timeZone:"Asia/Singapore",hour:"2-digit",minute:"2-digit"});
  const next=times.find(t=>t>at);
  const base="Bus "+job.service+" · Stop "+job.stop;
  let message;
  const patch={target:at};
  if(remaining<=30000){
    patch.done=true;
    message={title:job.walk?"Time to leave":"Get ready to board",
      body:base+" around "+time(at)+". "+(job.walk?job.walk+" min walk. ":"")+(next?"Next estimate "+time(next)+".":"")};
  }else if(job.target && at-job.target>=3*minute && !job.changed){
    patch.changed=true;
    message={title:"Bus timing changed",body:base+" now expected at "+time(at)+". Leave by "+time(leave)+"."};
  }else if(remaining<=5*minute && !job.warned){
    patch.warned=true;
    message={title:"Leave in about "+Math.ceil(remaining/minute)+" min",body:base+" · Leave by "+time(leave)+" for the "+time(at)+" bus."};
  }
  return {patch,message};
}

// A weekday time is the start of a monitoring window, in Singapore.
export function weekdayStart(clock,now){
  const sg=new Date(now+8*3600000);
  const [h,m]=clock.split(":").map(Number);
  sg.setUTCHours(h,m,0,0);
  while(sg.getTime()-8*3600000<=now || [0,6].includes(sg.getUTCDay())) sg.setUTCDate(sg.getUTCDate()+1);
  return sg.getTime()-8*3600000;
}
