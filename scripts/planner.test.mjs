import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { beforeDeadline, collectOptions } from "../api/_options.js";
import handler, { isMrtJourney } from "../api/route.js";

const { ranked, breakdown, mode, elapsed, badges } = vm.runInNewContext(
  readFileSync(new URL("../public/planner.js",import.meta.url),"utf8")+"\nroutePlanner");
const train = { minutes:45, start:679, end:724, transfers:1, walkMetres:300, affected:false,
  legs:[{mode:"WALK",minutes:3},{mode:"SUBWAY",route:"EW",minutes:22},{mode:"SUBWAY",route:"NE",minutes:16}] };
const bus = { minutes:43, start:683, end:726, transfers:0, walkMetres:500, affected:false,
  legs:[{mode:"BUS",route:"506",minutes:38},{mode:"WALK",minutes:5}] };
const mixed = {...bus,legs:[train.legs[1],bus.legs[0]]};

test("a 45-minute journey arriving at 12:04 beats 43 minutes arriving at 12:06",()=>{
  assert.equal(ranked([bus,train],"any","depart",null,"time")[0],train);
  assert.equal(ranked([bus,train],"any","now",null,"changes")[0],bus);
  assert.equal(ranked([bus,train],"any","now",null,"walk")[0],train);
});
test("arrive by chooses latest feasible departure, never prefers a late direct bus",()=>{
  assert.equal(ranked([train,bus],"any","arrive",727,"time")[0],bus);
  assert.equal(ranked([train,bus],"any","arrive",725,"changes")[0],train);
});
test("rank before deduplicating and prioritise unaffected routes",()=>{
  const earlier = {...train,end:719};
  assert.deepEqual(ranked([train,earlier],"any","now"),[earlier]);
  assert.equal(ranked([{...train,affected:true},bus],"any","now")[0],bus);
});
test("strict filters allow walk access and exclude mixed, LRT and walk-only",()=>{
  const pool=[train,bus,mixed,{legs:[{mode:"SUBWAY",route:"BP"}]},{legs:[{mode:"WALK"}]}];
  assert.deepEqual(ranked(pool,"bus","now"),[bus]);
  assert.deepEqual(ranked(pool,"mrt","now"),[train]);
  assert.equal(mode(mixed),"mixed");
});
test("in-trip wait and walk are included once in the journey total",()=>{
  assert.deepEqual({...breakdown(train)},{walk:3,ride:38,wait:4});
});
test("comparison keeps available options during a partial outage and reports total failure",async()=>{
  const search=async mode=>{
    if(mode==="TRANSIT") throw Error("unavailable");
    return [mixed,bus,train];
  };
  assert.deepEqual(await collectOptions("any",search,isMrtJourney),{partial:true,raw:[train,bus]});
  assert.deepEqual(await collectOptions("bus",search,isMrtJourney),{partial:false,raw:[bus]});
  await assert.rejects(collectOptions("any",async()=>{throw Error("offline")},isMrtJourney),/offline/);
});

test("All requests three modes, shares one authentication and dates the Singapore deadline", async t=>{
  const modes=[];
  let auth=0, result;
  const original=process.env;
  process.env={...original,ONEMAP_EMAIL:"mock",ONEMAP_PASSWORD:"mock"};
  t.after(()=>{process.env=original;});
  t.mock.method(globalThis,"fetch",async url=>{
    if(url.endsWith("/getToken")){
      auth++;
      return Response.json({access_token:"mock",expiry_timestamp:0});
    }
    const params=new URL(url).searchParams;
    modes.push(params.get("mode"));
    // Like the real OneMap: always plans forward from the given time, whatever arriveBy says.
    const [mm,dd,yy]=params.get("date").split("-");
    const startTime=Date.parse(`${yy}-${mm}-${dd}T${params.get("time")}+08:00`)+120000;
    const leg={mode:"BUS",route:"1",startTime,endTime:startTime+2400000,duration:2400,distance:9000,from:{name:"A",lat:1.33,lon:103.74},to:{name:"B",lat:1.33,lon:103.86}};
    return Response.json({plan:{itineraries:[{duration:2400,startTime,endTime:startTime+2400000,walkDistance:0,transfers:0,legs:[leg]}]}});
  });
  const req={headers:{},query:{from:"1.33,103.74",to:"1.33,103.86",when:"arrive",time:"08:45",compare:"1"}};
  await handler(req,{status(code){assert.equal(code,200);return this;},json(body){result=body;}});
  assert.deepEqual([...new Set(modes)].sort(),["BUS","RAIL","TRANSIT"]);
  assert.ok(result.itineraries.length);
  assert.equal(auth,1);
  assert.equal(result.partial,false);
  assert.equal(new Date(result.deadline).toISOString().slice(11,16),"00:45");
});

test("door-to-door totals include initial waiting without double counting or adding arrive-by slack",()=>{
  const journey={minutes:43,start:185000,end:2740000};
  assert.equal(elapsed(journey,1000),46);
  assert.equal(elapsed(journey,null),43);
  assert.equal(elapsed(journey,200000),43);
});
test("one badge per option, no endorsements for disrupted or late routes",()=>{
  const disrupted={...train,affected:true,end:701};
  const result=badges([bus,train,disrupted],"depart",null,"time");
  assert.equal(result.get(train),"Earliest arrival");
  assert.equal(result.get(bus),"Direct");
  assert.equal(result.has(disrupted),false);
  assert.equal(badges([bus,train],"arrive",725,"time").size,0);
  assert.equal(badges([bus,train],"arrive",727,"time").get(bus),"Latest departure");
  assert.equal(badges([bus,train],"depart",null,"walk").get(train),"Least walking");
});
test("arrive-by works back from the deadline and never leaves in the past",async()=>{
  const min=60000, deadline=1000*min;
  const every10=async at=>{const s=Math.ceil(at/(10*min))*10*min;return [{startTime:s,endTime:s+35*min},{startTime:s+10*min,endTime:s+45*min}];};
  const trips=await beforeDeadline(deadline,every10,0);
  assert.ok(trips.every(it=>it.endTime<=deadline));
  assert.equal(Math.max(...trips.map(it=>it.startTime)),960*min);
  const rushed=await beforeDeadline(deadline,every10,990*min);
  assert.ok(rushed.length && rushed.every(it=>it.startTime>=990*min));
  assert.equal((await beforeDeadline(deadline,async at=>at===deadline?[]:every10(at),0)).length>0,true);
});
