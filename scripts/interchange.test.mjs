import test from "node:test";
import assert from "node:assert/strict";
import { rankRoutes, viaOutram } from "../api/_interchange.js";

const rail = (route, from, to, fromStopCode) => ({mode:"SUBWAY",route,from,to,fromStopCode});
const jurong = "Jurong East MRT Station", potong = "Potong Pasir MRT Station";
const outram = "OUTRAM PARK MRT STATION";
const detour = {legs:[rail("EW",jurong,"Buona Vista","EW24"),rail("CC","Buona Vista","HarbourFront"),rail("NE","HarbourFront",potong)],minutes:52,transfers:2,affected:false};
const sg = t => Date.parse("2026-12-16T"+t+"+08:00");
const first = {start:sg("07:48:05"),end:sg("08:10:56"),walkMetres:126,
  legs:[{mode:"WALK",metres:126}, {...rail("EW",jurong,outram,"EW24"),end:sg("08:10:56")}]};
const second = {start:sg("08:11:18"),end:sg("08:30:40"),walkMetres:418,
  legs:[{mode:"WALK",metres:354,minutes:6},{...rail("NE",outram,potong,"NE3"),start:sg("08:17:00")},{mode:"WALK",metres:64}]};
function check({routes=[detour],avoid=[],maxWalk=1000,arriveBy=false,a=first,b=second,calls=[]}={}) {
  return viaOutram(routes,"J","P",{maxWalk,arriveBy},avoid,async(from,to,opts)=>{
    calls.push({from,to,...opts});
    return [from==="J"?a:b];
  });
}

test("Jurong East to Potong Pasir includes the walking transfer and wait", async()=>{
  const calls=[];
  const alt=await check({calls});
  assert.equal(calls.length,2);
  assert.equal(calls[1].time,"08:11:00");
  assert.equal(calls[1].date,"12-16-2026");
  assert.equal(alt.minutes,43);
  assert.equal(alt.walkMetres,544);
  assert.equal(alt.transfers,1);
  assert.equal(alt.fare,null);
  assert.equal(rankRoutes([detour,alt],false)[0],alt);
  assert.deepEqual(alt.legs.map(l=>l.route).filter(Boolean),["EW","NE"]);
  const extra=[];
  assert.equal(await check({routes:[detour,alt],calls:extra}),null);
  assert.equal(extra.length,0);
});
test("arrive by works backward from the connecting walk",async()=>{
  const calls=[];
  assert.ok(await check({arriveBy:true,calls}));
  assert.equal(calls[0].to,"P");
  assert.equal(calls[1].time,"08:11:00");
  assert.equal(calls[1].arriveBy,true);
});
test("skip unrelated trips, direct rides and disrupted lines without extra calls",async()=>{
  const calls=[];
  for(const opts of [{routes:[]},{routes:[first]},{avoid:["EW"]},{avoid:["NE"]}])
    assert.equal(await check({...opts,calls}),null);
  assert.equal(calls.length,0);
});
test("do not invent an impossible transfer or exceed the walking budget",async()=>{
  for (const opts of [{maxWalk:500},{b:{...second,start:sg("08:10:00")}},
    {b:{...second,legs:second.legs.slice(1)}},{b:{...second,affected:true}},{a:detour}])
    assert.equal(await check(opts),null);
});
test("reverse journey uses the NE platform as its waypoint",async()=>{
  const reverse = {...detour,legs:[rail("NE",potong,"Serangoon","NE10"),rail("CC","Serangoon","Buona Vista"),{...rail("EW","Buona Vista",jurong),toLng:103.742}]};
  const calls=[];
  const result=await check({routes:[reverse],calls,
    a:{...first,legs:[{...rail("NE",potong,outram),end:first.end}]},
    b:{...second,legs:[second.legs[0],{...rail("EW",outram,jurong),start:second.legs[1].start}]}});
  assert.ok(result);
  assert.equal(calls[0].to,"1.2797397,103.8395135");
});
test("keep separate interchanges, retaining the faster of repeated departures",()=>{
  const slow={...detour,minutes:60};
  const different={...detour,legs:[{...detour.legs[0],to:"Other stop"},...detour.legs.slice(1)]};
  assert.deepEqual(rankRoutes([slow,detour,different],false),[detour,different]);
  const simpler={...first,minutes:55,transfers:0,affected:false};
  assert.equal(rankRoutes([detour,simpler],true)[0],simpler);
  assert.equal(rankRoutes([detour,simpler],false)[0],detour);
});
