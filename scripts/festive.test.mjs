import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../public/festive.js",import.meta.url),"utf8");
const theme=runInNewContext(source.split("(() => {")[0]+"\nseasonalTheme");
const peak=runInNewContext(source.split("(() => {")[0]+"\nisPeak");
test("season starts at Singapore midnight and crosses the year boundary",()=>{
  assert.equal(theme(Date.parse("2026-11-30T15:59:59Z")),"off");
  assert.equal(theme(Date.parse("2026-11-30T16:00:00Z")),"christmas");
  assert.equal(theme(Date.parse("2026-12-29T16:00:00Z")),"newyear");
  assert.equal(theme(Date.parse("2027-01-01T16:00:00Z")),"newyear");
  assert.equal(theme(Date.parse("2027-01-10T15:59:59Z")),"newyear");
  assert.equal(theme(Date.parse("2027-01-10T16:00:00Z")),"off");
});
test("Singapore celebrations use the correct 2027 dates",()=>{
  for(const [date,expected] of Object.entries({"02-06":"lunar","03-10":"raya","08-09":"national","10-28":"deepavali","12-25":"christmas","05-01":"off"}))
    assert.equal(theme(Date.parse("2027-"+date+"T12:00:00+08:00")),expected);
});
test("peak hour is for working weekdays only",()=>{
  for(const [when,expected] of Object.entries({"2027-01-04T08:00":true,"2027-01-04T17:30":true,"2027-01-04T20:00":false,"2027-01-04T12:00":false,"2027-01-01T17:30":false,"2027-01-02T08:00":false,"2027-01-03T18:00":false,"2027-02-08T08:00":false}))
    assert.equal(peak(Date.parse(when+":00+08:00")),expected,when);
});
