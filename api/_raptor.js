// Singapore service dates. The graph only proposes interchanges; OneMap
// must route the access, transfer and exit walks before a rider sees one.
export function stationKey(name="") {
  return name.toLowerCase().replace(/\b(?:mrt|lrt|station|interchange|platform [a-z]|[a-z]{2}\d{1,2}[a-z]?)\b/g,"")
    .replace(/[^a-z0-9]/g,"");
}

const DAY=86400, SG=8*3600;
function active(network,midnight) {
  const day=new Date((midnight+SG)*1000);
  const date=day.toISOString().slice(0,10).replaceAll("-","");
  const ids=new Set(network.calendar.filter(([,start,end,days])=>
    start<=date && date<=end && days[day.getUTCDay()]==="1").map(([id])=>id));
  for(const [id,d,type] of network.exceptions) {
    if (d===date) type==="1" ? ids.add(id) : ids.delete(id);
  }
  return ids;
}

// Round k adds a boarding to labels from round k-1. Scan each marked
// pattern's trips independently so express trains can overtake local trains.
export function raptor(network, starts, ends, at, reverse=false, avoid=[]) {
  const day=Math.floor((at+SG)/DAY)*DAY-SG;
  const calendars=[day-DAY,day,day+DAY].map(d=>[d,active(network,d)]);
  const dir=reverse ? -1 : 1;
  const better=(t,label)=>!label || dir*(t-label.time)<0;
  const labels=new Map();
  for(const [stop,cost] of (reverse ? ends : starts))
    labels.set(stop,{time:at+dir*cost,path:[]});
  let marked=new Set(labels.keys());
  const targets=reverse ? starts : ends;
  const options=[];
  for(let round=1;round<=4 && marked.size;round++){
    const updates=new Map();
    for (const p of network.patterns) {
      if (avoid.some(code=>p.line.toUpperCase().startsWith(code)) || !p.names.some(n=>marked.has(n))) continue;
      for(const [base,services] of calendars) for (const [id,times] of p.runs) {
        if (!services.has(id) || base+times.at(-1)<at-(reverse?14400:0) ||
            base+times[0]>at+(reverse?0:14400)) continue;
        let board=null;
        for(let i=reverse?p.names.length-1:0;i>=0 && i<p.names.length;i+=dir){
          const stop=p.names[i];
          const time=base+times[2*i+(reverse?1:0)];
          if(board && (reverse?p.board[i]:p.alight[i]) && better(time,labels.get(stop)) && better(time,updates.get(stop))){
            const from=reverse?i:board.index, to=reverse?board.index:i;
            const leg={line:p.line,from:p.names[from],to:p.names[to],point:p.points[to]};
            updates.set(stop,{time,path:reverse?[leg,...board.prev.path]:[...board.prev.path,leg]});
          }
          if(board || !marked.has(stop) || !(reverse?p.alight[i]:p.board[i])) continue;
          const prev=labels.get(stop);
          const change=prev.path.length ? Math.max(300,network.transfers[stop]||0) : 0;
          if(dir*(base+times[2*i+(reverse?0:1)]-prev.time)>=change) board={index:i,prev};
        }
      }
    }
    for (const [stop,label] of updates) {
      labels.set(stop,label);
      if(targets.has(stop)) options.push({...label,time:label.time+dir*targets.get(stop)});
    }
    marked=new Set(updates.keys());
  }
  return options.sort((a,b)=>dir*(a.time-b.time)||a.path.length-b.path.length);
}

// A partial timetable from this request is usable even without DataMall.
// Intermediate calls can reveal a shared station across unrelated itineraries.
// Never present these stitched times as actual departures.
export function observedRail(results,requestedAt) {
  const day=Math.floor((requestedAt/1000+SG)/DAY)*DAY-SG;
  const date=new Date((day+SG)*1000).toISOString().slice(0,10).replaceAll("-","");
  const patterns=[];
  for(const it of results) for(const l of it.legs) {
    if(l.mode!=="SUBWAY" || !l.route || !(l.stopList?.length>=2)) continue;
    const names=l.stopList.map(s=>stationKey(s.n));
    const points=l.stopList.map(s=>[s.lat,s.lng]);
    const times=l.stopList.map((s,i)=>(i===0 ? l.start : i===names.length-1 ? l.end : s.t)/1000-day);
    if(names.some(n=>!n) || times.some((t,i)=>!Number.isFinite(t) || t<0 || t>2*DAY || (i && t<=times[i-1])) ||
       points.some(([lat,lng])=>!(lat>1 && lat<1.6 && lng>103 && lng<105))) continue;
    patterns.push({line:l.route,names,points,board:names.map(()=>true),alight:names.map(()=>true),
      runs:[["observed",times.flatMap(t=>[t,t])]]});
  }
  return {patterns,calendar:[],exceptions:[["observed",date,"1"]],transfers:{}};
}

export function propose(network,results,requestedAt,reverse,avoid,fewer) {
  const starts=new Map(), ends=new Map(), seen=new Set();
  const add=(set,name,cost)=>{
    const key=stationKey(name);
    if(key && cost>=0 && cost<3600) set.set(key,Math.min(set.get(key)??Infinity,cost));
  };
  for(const it of results) {
    const rides=it.legs.filter(l=>l.mode!=="WALK");
    const first=rides[0], last=rides.at(-1);
    if(first?.mode==="SUBWAY") add(starts,first.from,(first.start-it.start)/1000);
    if(last?.mode==="SUBWAY") add(ends,last.to,(it.end-last.end)/1000);
    for(let i=1;i<rides.length;i++) if(rides[i-1].mode==="SUBWAY" && rides[i].mode==="SUBWAY")
      seen.add(stationKey(rides[i-1].to));
  }
  if(!starts.size || !ends.size) return null;
  const options=raptor(network,starts,ends,requestedAt/1000,reverse,avoid);
  if(fewer) options.sort((a,b)=>a.path.length-b.path.length);
  for(const {path} of options) {
    for(const leg of path.slice(0,-1)) {
      if(!seen.has(leg.to) && !starts.has(leg.to) && !ends.has(leg.to))
        return {station:leg.to,platform:leg.point.join(",")};
    }
  }
  return null;
}
