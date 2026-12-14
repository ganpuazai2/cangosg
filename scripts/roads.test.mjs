import {test} from "node:test";
import assert from "node:assert/strict";
import {snapshot,reports} from "../api/traffic.js";

test("signs are separate and repeated messages collapse",()=>{
  const event={Message:"(12/12)13:55 Heavy Traffic",Type:"Heavy Traffic",Latitude:"1.3",Longitude:"103.85"};
  assert.equal(reports([event])[0].time,"12/12 13:55");
  assert.deepEqual(reports([event,event],true).map(i=>i.type),["EMAS"]);
});
test("send slow segments only, preserve direction and reject missing feeds",async()=>{
  const link={LinkID:"23",SpeedBand:"1",StartLat:1.32,StartLon:103.8,EndLat:1.321,EndLon:103.81};
  const data=await snapshot(async()=>[link,{...link,LinkID:24,SpeedBand:4}]);
  assert.equal(data.count,2);
  assert.deepEqual(data.slow,[[1.32,103.8,1.321,103.81,1]]);
  await assert.rejects(snapshot(async()=>[]));
});
