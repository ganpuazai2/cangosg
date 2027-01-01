import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import handler from "../api/route.js";

const planner=vm.runInNewContext(
  readFileSync(new URL("../public/planner.js",import.meta.url),"utf8")+"\nroutePlanner",
  {TextDecoder});
const minute=60000;
const initial={start:10*minute,end:60*minute,transfers:2,walkMetres:500,legs:[{mode:"SUBWAY",route:"CC"}]};
const extra={start:15*minute,end:51*minute,transfers:1,walkMetres:550,legs:[{mode:"SUBWAY",route:"NE"}]};
const plan={its:[initial],pool:[initial],order:"time",when:"depart"};

test("suggest a verified earlier arrival without mutating the displayed list",()=>{
  const offer=planner.improvement(plan,"any",extra);
  assert.equal(offer.label,"Arrive 9 min earlier");
  assert.equal(offer.next[0],extra);
  assert.deepEqual(plan.its,[initial]);
  assert.deepEqual(plan.pool,[initial]);
  assert.equal(planner.improvement(plan,"bus",extra),null);
  assert.equal(planner.improvement(plan,"any",{...extra,affected:true}),null);
  assert.equal(planner.improvement(plan,"any",{...extra,end:initial.end-1000}),null);
  assert.equal(planner.improvement({...plan,order:"walk"},"any",extra),null);
});
test("arrive-by compares latest feasible departure and rejects late arrivals",()=>{
  const arrive={...plan,when:"arrive",deadline:initial.end};
  assert.equal(planner.improvement(arrive,"mrt",extra).label,"Leave 5 min later");
  assert.equal(planner.improvement(arrive,"mrt",{...extra,end:initial.end+1}),null);
});
test("split UTF-8 and a broken follow-up leave the first routes readable",async()=>{
  const bytes=new TextEncoder().encode('{"name":"地铁"}\n{"extra":');
  const stream=new ReadableStream({start(c){
    c.enqueue(bytes.slice(0,10));c.enqueue(bytes.slice(10));c.close();
  }});
  const messages=planner.messages(stream);
  assert.equal((await messages.next()).value.name,"地铁");
  await assert.rejects(messages.next(),/JSON/);
  assert.equal(stream.locked,false);
});
test("handler writes the first routes before optional verification and tolerates its failure",async t=>{
  const env=process.env;
  process.env={...env,ONEMAP_EMAIL:"mock",ONEMAP_PASSWORD:"mock"};
  t.after(()=>{process.env=env;});
  const legs=["EW","CC","NE"].map((route,i)=>({mode:"SUBWAY",route,from:{name:"Station "+i,stopCode:i?"CC1":"EW24"},to:{name:"Station "+(i+1)},duration:600}));
  const events=[];
  t.mock.method(globalThis,"fetch",async url=>{
    if(url.endsWith("/getToken")) return Response.json({access_token:"mock",expiry_timestamp:0});
    const qs=new URL(url).searchParams;
    if(qs.get("end")!=="1.33,103.86"){
      events.push("verify");
      throw Error("optional request failed");
    }
    return Response.json({plan:{itineraries:[{legs,duration:1800,transfers:2}]}});
  });
  const req={headers:{},query:{from:"1.33,103.74",to:"1.33,103.86",only:"mrt",compare:"1",progress:"1"}};
  const headers={};
  let first,last;
  await handler(req,{
    setHeader(k,v){headers[k]=v;},
    write(line){events.push("first");first=JSON.parse(line);this.headersSent=true;},
    end(line){events.push("end");last=JSON.parse(line);}
  });
  assert.match(headers["Content-Type"],/ndjson/);
  assert.deepEqual(events,["first","verify","end"]);
  assert.equal(first.itineraries.length,1);
  assert.equal(last.extra,null);
});
