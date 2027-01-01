import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { compileRail } from "./build-rail.mjs";
import { observedRail, propose, raptor } from "../api/_raptor.js";
import { viaProposal, usefulRail } from "../api/_interchange.js";

// Deliberately synthetic times, never bundled with the app.
const csv={
  routes:"route_id,route_type,route_short_name\nx,1,EW\ny,1,NE",
  stops:"stop_id,stop_name,stop_lat,stop_lon\na,Jurong East,1.33,103.74\nb,EW16 Outram Park,1.28,103.838\nc,Outram Park MRT Station,1.28,103.839\nd,Potong Pasir,1.33,103.87",
  trips:"route_id,trip_id,service_id\nx,one,sg\ny,two,sg\ny,early,sg",
  stop_times:"trip_id,stop_sequence,stop_id,arrival_time,departure_time\none,2,b,08:11:00,08:11:00\none,1,a,07:50:00,07:50:00\ntwo,1,c,08:17:00,08:17:00\ntwo,2,d,08:30:00,08:30:00\nearly,1,c,08:12:00,08:12:00\nearly,2,d,08:25:00,08:25:00",
  calendar_dates:"service_id,date,exception_type\nsg,20261216,1"
};
function feed(extra={}) {
  return compileRail(zipSync(Object.fromEntries(Object.entries({...csv,...extra}).map(([k,v])=>[k+".txt",strToU8(v)]))));
}
const at=t=>Date.parse("2026-12-16T"+t+":00+08:00");
const args=[new Map([["jurongeast",120]]),new Map([["potongpasir",60]])];
const dep=at("07:45");
test("train ZIP to RAPTOR, missed connection skipped and final walk counted",()=>{
  const [result]=raptor(feed(),...args,dep/1000);
  assert.equal(result.time,at("08:31")/1000);
  assert.deepEqual(result.path.map(l=>l.line),["EW","NE"]);
  const [back]=raptor(feed(),...args,at("08:31")/1000,true);
  assert.equal(back.time,at("07:48")/1000);
  assert.deepEqual(back.path,result.path);
  assert.deepEqual(raptor(feed(),...args,at("08:30")/1000,true),[]);
});
test("skip expired schedules, cancelled dates, closed lines and inaccessible changes",()=>{
  assert.deepEqual(raptor(feed(),...args,dep/1000+86400),[]);
  assert.deepEqual(raptor(feed(),...args,dep/1000,false,["NE"]),[]);
  const blocked=feed({transfers:"from_stop_id,to_stop_id,transfer_type\nb,c,3"});
  assert.deepEqual(raptor(blocked,...args,dep/1000),[]);
  const calendar="service_id,start_date,end_date,monday,tuesday,wednesday,thursday,friday,saturday,sunday\nsg,20261201,20261231,1,1,1,1,1,1,1";
  assert.deepEqual(raptor(feed({calendar,calendar_dates:csv.calendar_dates.replace(",1",",2")}),...args,dep/1000),[]);
});
test("service times over 24:00 use the previous Singapore calendar day",()=>{
  const network=feed({stop_times:csv.stop_times.replaceAll("07:","24:").replaceAll("08:","25:")});
  assert.equal(raptor(network,...args,dep/1000+17*3600)[0].time,at("08:31")/1000+17*3600);
});
const stop=(n,t)=>({n,t:at(t),lat:1.28,lng:103.838});
const rail=(route,stopList)=>({mode:"SUBWAY",route,stopList,from:stopList[0].n,to:stopList.at(-1).n,
  start:stopList[0].t,end:stopList.at(-1).t});
const ew=rail("EW",[stop("Jurong East","07:50"),stop("Outram Park","08:11"),stop("Raffles Place","08:16")]);
const ne=rail("NE",[stop("HarbourFront","08:13"),stop("Outram Park","08:17"),stop("Potong Pasir","08:30")]);
const bus={mode:"BUS"};
const results=[{start:dep,legs:[ew,bus]},{end:at("08:31"),legs:[bus,ne]}];
test("separate OneMap itineraries expose an unseen train interchange with no static feed",()=>{
  const pivot=propose(observedRail(results,dep),results,dep,false,[],false);
  assert.deepEqual(pivot,{station:"outrampark",platform:"1.28,103.838"});
  assert.deepEqual(propose(feed(),results,dep,false,[],false),pivot);
  assert.equal(propose(feed(),results,dep,false,["EW"],false),null);
});
test("OneMap must verify the actual interchange and route the walking connection",async()=>{
  const pivot=propose(feed(),results,dep,false,[],false);
  const a={legs:[rail("EW",ew.stopList.slice(0,2))],start:at("07:50"),end:at("08:11"),walkMetres:0};
  const b={legs:[{mode:"WALK",metres:275},rail("NE",ne.stopList.slice(1))],start:at("08:12"),end:at("08:30"),walkMetres:275};
  const run=()=>viaProposal(pivot,"A","B",{requestedAt:dep,maxWalk:500},async from=>[from==="A"?a:b]);
  assert.equal((await run()).transfers,1);
  b.legs.shift();
  assert.equal(await run(),null);
  b.legs[0].from="Somewhere Else";
  assert.equal(await run(),null);
});

test("do not add a train option that loses on arrival, transfers and walking",()=>{
  const existing={legs:[ew,ne],transfers:1,walkMetres:300,end:at("08:30")};
  const later={...existing,end:at("08:35")};
  assert.equal(usefulRail(later,[existing],{}),false);
  assert.equal(usefulRail({...later,walkMetres:200},[existing],{}),true);
  assert.equal(usefulRail(later,[{...existing,legs:[bus]}],{}),true);
});
