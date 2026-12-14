import { datamall, send, limited } from "./_lib.js";

const valid=(lat,lng)=>lat>1 && lat<1.6 && lng>103 && lng<105;
async function rows(path, signal=AbortSignal.timeout(5500)) {
  const data=await datamall(path,signal);
  if(!Array.isArray(data.value))throw new Error("Missing data");
  return data.value;
}
export function reports(data, sign=false) {
  const seen=new Set(), out=[];
  for (const item of data) {
    const text=String(item.Message||"").replace(/\s+/g," ").trim();
    const lat=Number(item.Latitude), lng=Number(item.Longitude);
    const date=text.match(/^\((\d+\/\d+)\)(\d{1,2}:\d{2})\s*/);
    const message=text.slice(date?.[0].length||0);
    if (!valid(lat,lng)||!message || (sign && seen.has(message))) continue;
    seen.add(message);
    out.push({type:sign?"EMAS":item.Type||"Misc.",message,lat,lng,time:date?.slice(1).join(" ")});
  }
  return out;
}
// One shared, compact snapshot of slow links, fetched only for active bus journeys.
export async function snapshot(get=rows) {
  const signal=AbortSignal.timeout(14000);
  const slow=[], seen=new Set();
  let count=0, complete=false;
  pages: for(let offset=0;offset<30000 && !signal.aborted;offset+=2000){
    const batch=await Promise.allSettled([0,500,1000,1500].map(n=>get("/v4/TrafficSpeedBands?$skip="+(offset+n),signal)));
    for(const page of batch){
      if(page.status==="rejected") break pages;
      const links=page.value;
      for(const link of links){
        const id=link.LinkID, band=Number(link.SpeedBand);
        if(seen.has(id))continue;
        seen.add(id);
        const coords=[link.StartLat,link.StartLon,link.EndLat,link.EndLon].map(Number);
        if(!valid(coords[0],coords[1])||!valid(coords[2],coords[3])||!(band>=1 && band<=8))continue;
        count++;
        if(band<=2) slow.push([...coords.map(x=>+x.toFixed(5)),band]);
      }
      if(links.length<500){complete=true;break pages;}
    }
  }
  if(!count)throw new Error("Speed data unavailable");
  return {slow,count,complete,asOf:Date.now()};
}
let pending, saved;
export default async function handler(req,res){
  if(limited(req,res))return;
  if(req.query.view==="speeds"){
    if(!saved || Date.now()-saved.asOf>285000){
      pending ||= snapshot().catch(()=>({unavailable:true,asOf:Date.now()})).finally(()=>{pending=null;});
      saved=await pending;
    }
    const ttl=Math.max(1,300-Math.ceil((Date.now()-saved.asOf)/1000));
    res.setHeader("Cache-Control","s-maxage="+ttl);
    return send(res,200,saved);
  }
  const [events,signs]=await Promise.allSettled([rows("/TrafficIncidents"),rows("/VMS")]);
  if(events.status==="rejected" && signs.status==="rejected")return send(res,503,{error:"Traffic unavailable"});
  res.setHeader("Cache-Control","s-maxage=120");
  return send(res,200,{incidents:reports(events.value||[]),signs:reports(signs.value||[],true),
    incidentDown:!events.value,signsDown:!signs.value,asOf:Date.now()});
}
