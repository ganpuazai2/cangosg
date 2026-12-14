import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const check = runInNewContext(readFileSync(new URL("../public/connections.js",import.meta.url),"utf8")+"\nconnectionChecks");
const minute=60000, now=1800000000000, at=m=>now+m*minute;
const walk=minutes=>({mode:"WALK",minutes,start:now,end:at(minutes)});
const bus={mode:"BUS",route:"88",fromStopCode:"53231",start:at(5),end:at(12),minutes:7};
const second={...bus,route:"143",fromStopCode:"52009",start:at(18),end:at(35)};
const feed=(service,...times)=>({ts:now,services:[{service,next:times.map(t=>({at:at(t),live:true}))}]});
test("walking and boarding margin rule out early buses",()=>{
  const [c]=check([walk(4),bus],{53231:feed("88",3,5,10)},now,3,true);
  assert.equal(c.depart,at(10));assert.equal(c.skipped,at(5));assert.equal(c.slack,6);
});
test("later first bus propagates to transfer and final walk",()=>{
  const [,c]=check([walk(4),bus,walk(3),second,walk(4)],{53231:feed("88",9),52009:feed("143",18,20,25)},now,3,true);
  assert.equal(c.ready,at(19));assert.equal(c.depart,at(25));assert.equal(c.arrival,at(46));
});
test("no bus in the prediction window means no arrival claim",()=>{
  const [c]=check([walk(8),bus],{53231:feed("88",1,3,6)},now,1,true);
  assert.equal(c.depart,null);assert.equal(c.arrival,undefined);
});
test("expired and offline predictions use timetable labels",()=>{
  for(const extra of [{_stale:now},{ts:at(-2)}]){
    const [c]=check([walk(3),bus],{53231:{...feed("88",7),...extra}},now,1,true);
    assert.equal(c.source,"Timetable");assert.equal(c.depart,at(5));
  }
});
test("a tight connection is labelled even without a later option",()=>{
  const [c]=check([walk(4),bus],{53231:feed("88",5)},now,3,true);
  assert.equal(c.tight,true);assert.equal(c.next,undefined);
});
test("train and future trips do not claim live departures",()=>{
  const [train]=check([walk(2),{...bus,mode:"SUBWAY"}],{53231:feed("88",3)},now,1,true);
  assert.equal(train.source,"Timetable");
  const [future]=check([walk(2),bus],{53231:feed("88",3)},now,1,false);
  assert.equal(future.depart,at(5));assert.equal(future.source,"Timetable");
});
test("ride mode shifts stop estimates without changing the timetable",()=>{
  const ride = runInNewContext(readFileSync(new URL("../public/connections.js",import.meta.url),"utf8")+"\nrideEstimate");
  const legs = [walk(4),{...bus,stopList:[{t:at(6)}]},walk(3)];
  const checks = check(legs,{53231:feed("88",9)},now,1,true);
  const updated = ride({legs},checks,now);
  assert.equal(updated.legs[1].start,at(9));
  assert.equal(updated.legs[1].stopList[0].t,at(10));
  assert.equal(legs[1].stopList[0].t,at(6));
  assert.equal(updated.end,at(19));
});
