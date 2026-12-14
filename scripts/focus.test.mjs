import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../public/focus.js",import.meta.url),"utf8");
const focus=runInNewContext(source.split("let focusSession")[0]+"\ndepartureFocus");
const now=1800000000000, at=m=>now+m*60000;
function sample(...minutes){
  return {service:"88",now,walk:4,margin:3,online:true,data:{ts:now,services:[
    {service:"88",next:minutes.map(m=>({at:at(m),live:true}))}
  ]}};
}
test("skip a tight bus and show departure for a later bus",()=>{
  const result=focus(sample(5,10,22));
  assert.equal(result.leave,at(3));
  assert.equal(result.next,at(22));
  assert.equal(result.skipped,true);
});
test("a revised prediction changes the departure time",()=>{
  const r=focus({...sample(11,25),target:at(10)});
  assert.equal(r.leave,at(4));
});
test("keep the display at leave now until the walking window closes",()=>{
  const s={...sample(6,20),target:at(6)};
  assert.ok(focus(s).leave<now);
  assert.equal(focus({...s,walk:7}).at,at(20));
});
test("zero walking time is valid but unknown walking time needs input",()=>{
  assert.equal(focus({...sample(6),walk:0}).leave,at(3));
  assert.equal(focus({...sample(6),walk:null}).pause,"Set walk time");
});
test("never count down offline, cached, stale, unstable or scheduled-only data",()=>{
  const s=sample(10);
  for (const override of [{online:false},{unreliable:true},{now:at(1)},{data:{...s.data,_stale:now}}])
    assert.ok(focus({...s,...override}).pause);
  s.data.services[0].next[0].live=false;
  assert.equal(focus(s).pause,"No live bus");
});