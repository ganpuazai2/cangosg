import { test } from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const engine=runInNewContext(readFileSync(new URL("../public/commute.js",import.meta.url),"utf8")+"\ncommuteMath");
const path=[[1.3,103.8],[1.3,103.809]];
const leg={mode:"BUS",points:path,metres:1000,minutes:3,route:"156"};
const slow=[1.3,103.8,1.3,103.808,1];
const crash={type:"Accident",lat:1.3002,lng:103.805};
const inspect=(links,events=[],ride=leg)=>engine.analyze([ride],events,engine.index(links),x=>x);
test("match reports between vertices, exclude distant incidents and rail",()=>{
  assert.equal(inspect([],[crash]).near.length,1);
  assert.equal(inspect([],[{...crash,lat:1.302}]).warning,false);
  assert.equal(inspect([slow],[crash],{...leg,mode:"SUBWAY"}).warning,false);
  assert.equal(inspect([],[],{...leg,points:null}).missing,true);
});
test("exclude cross traffic, opposite lanes, parallel roads and isolated short patches",()=>{
  const links=[[1.3,103.808,1.3,103.8,1],[1.3,103.8,1.3,103.801,1],
    [1.299,103.806,1.302,103.806,1],[1.3005,103.8,1.3005,103.808,1]];
  assert.equal(inspect(links).warning,false);
});
test("estimate uses schedule baseline and sustained directional slow segments only once",()=>{
  assert.equal(inspect([slow,slow]).minutes,3);
  assert.equal(inspect([slow],[],{...leg,minutes:9}).minutes,0);
  assert.equal(inspect([],[crash]).minutes,0);
  assert.equal(leg.minutes,3);
});
test("regular trips require separate similar days, local time, and recency",()=>{
  const now=Date.parse("2026-12-14T08:00:00+08:00");
  const trip=(d,m=0)=>({to:{name:"Orchard"},t:now-d*86400000+m*60000});
  assert.equal(engine.usual([trip(7),trip(7,2)],now),undefined);
  assert.equal(engine.usual([trip(7),trip(14,70),trip(35),trip(1)],now),undefined);
  assert.equal(engine.usual([trip(7,15),trip(14,40)],now).to.name,"Orchard");
});
test("critical events rank before other advisories",()=>{
  assert.ok(engine.severity({type:"Heavy Traffic"})>engine.severity({type:"Roadwork"}));
});