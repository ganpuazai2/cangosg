import {test} from "node:test";
import assert from "node:assert/strict";
import {assess,weekdayStart} from "../public/departure.mjs";
import {manage,processDue} from "../api/_departures.js";

const minute=60000,now=Date.parse("2026-12-18T08:00:00+08:00");
const at=min=>now+min*minute;
const sample={action:"save",device:"a".repeat(64),stop:"53231",service:"88",walk:4,margin:1,clock:null,
  subscription:{endpoint:"https://fcm.googleapis.com/test-only",keys:{auth:"x".repeat(22),p256dh:"y".repeat(87)}}};
function feed(time,...arrivalMinutes){
  return {ts:time,services:[{service:"88",next:arrivalMinutes.map(n=>({at:at(n),live:true}))}]};
}
function memory(){
  const jobs=new Map();
  return {jobs,get:id=>jobs.get(id),set:(id,j)=>j?jobs.set(id,j):jobs.delete(id),due:t=>[...jobs.keys()].filter(id=>jobs.get(id).due<=t),lock:async(id,fn)=>{await fn();return true;}};
}

test("head-up once, departure once, later bus shown and alert removed",async()=>{
  const store=memory(),sent=[];
  assert.equal((await manage(store,sample,now))[0],200);
  for(const n of [0,1,2,5,6])await processDue(store,async()=>feed(at(n),10,25),async(_,m)=>sent.push(m),at(n));
  assert.equal(sent.length,2);
  assert.match(sent[0].title,/5 min/);
  assert.match(sent[1].body,/Next estimate 08:25/);
  assert.equal(store.jobs.size,0);
});
test("offline, stale and scheduled data cannot trigger a departure",()=>{
  for(const d of [{...feed(now,5),_stale:now},feed(at(-2),5),{ts:now,services:[{service:"88",next:[{at:at(5),live:false}]}]}])assert.equal(assess(sample,d,now),null);
});
test("a later prediction generates one timing change alert",()=>{
  const a=assess({...sample,target:at(8)},feed(now,12),now);
  assert.match(a.message.title,/changed/);
  assert.equal(assess({...sample,...a.patch},feed(now,18),now).message,undefined);
});
test("weekday monitoring skips weekends and reschedules after delivery",async()=>{
  const store=memory();
  assert.equal(weekdayStart("07:30",now),Date.parse("2026-12-21T07:30:00+08:00"));
  await manage(store,{...sample,clock:"08:01"},now);
  assert.equal((await processDue(store,async()=>feed(at(1),6),async()=>{},at(1))).sent,1);
  assert.equal([...store.jobs.values()][0].due,Date.parse("2026-12-21T08:01:00+08:00"));
});
test("replace, query and cancel the device alert",async()=>{
  const store=memory();
  await manage(store,sample,now);
  await manage(store,{...sample,walk:7},now);
  assert.equal(store.jobs.size,1);
  const [,status]=await manage(store,{...sample,action:"status"},now);
  assert.equal(status.walk,7);
  assert.equal(status.subscription,undefined);
  await manage(store,{...sample,action:"cancel"},now);
  assert.equal(store.jobs.size,0);
});
test("retire expired subscriptions, retry temporary delivery errors",async()=>{
  const store=memory();
  await manage(store,sample,now);
  for(const statusCode of [503,410]){
    await processDue(store,async()=>feed(now,5),async()=>{throw {statusCode};},now);
    assert.equal(store.jobs.size,statusCode===410?0:1);
  }
});
test("no subscription on invalid settings and no push past the window",async()=>{
  const store=memory();
  for(const input of [{clock:"25:00"},{margin:-1},{walk:32},{subscription:null}])
    assert.equal((await manage(store,{...sample,...input},now))[0],400);
  await manage(store,sample,now);
  const report=await processDue(store,async()=>feed(at(61),66),async()=>{},at(61));
  assert.equal(report.sent,0);
  assert.equal(store.jobs.size,0);
});
test("background test goes through worker once without touching a commute",async()=>{
  const store=memory(),messages=[];
  await manage(store,{...sample,clock:"07:30"},now);
  const submit=()=>manage(store,{...sample,action:"test"},now);
  await submit();
  await submit();
  const check=time=>processDue(store,async()=>{throw Error("no transit query needed");},async(_,m)=>messages.push(m),time);
  assert.equal((await check(now)).checked,0);
  assert.equal((await check(at(1))).sent,1);
  assert.equal(messages[0].test,true);
  assert.equal((await check(at(2))).checked,0);
  assert.equal(store.jobs.size,1);
  assert.equal([...store.jobs.values()][0].clock,"07:30");
});
test("replacing a reminder during a slow feed lookup suppresses the obsolete alert",async()=>{
  const store=memory();
  await manage(store,sample,now);
  const report=await processDue(store,async()=>{
    await manage(store,{...sample,service:"99"},now+1000);
    return feed(now,5);
  },async()=>assert.fail(),now);
  assert.equal(report.sent,0);
  assert.equal(report.failed,0);
});
