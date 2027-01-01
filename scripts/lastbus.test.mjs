import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { packTimes } from "./bus-times.mjs";

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");
const row = (ServiceNo, StopSequence, BusStopCode, times, Direction = 1) => {
  const [WD_FirstBus, WD_LastBus, SAT_FirstBus, SAT_LastBus, SUN_FirstBus, SUN_LastBus] = times.split(" ");
  return { ServiceNo, Direction, StopSequence, BusStopCode, WD_FirstBus, WD_LastBus, SAT_FirstBus, SAT_LastBus, SUN_FirstBus, SUN_LastBus };
};
const files = packTimes([
  row("3", 1, "75009", "0505 2335 0515 2336 0515 2339"), row("3", 2, "76139", "0542 0033 0539 0033 0538 0031"), row("3", 3, "75009", "0547 0137 0544 0137 0542 0134"),
  row("27A", 1, "76139", "0639 1033 - - - -"), row("27A", 2, "76999", "0700 1050 - - - -"),
  row("20", 1, "76139", "0600 2310 0600 2310 0600 2200"), row("20", 2, "76999", "0610 2320 0610 2320 0610 2210"),
  row("9", 2, "76139", "0610 2350 - - - -", 1), row("9", 3, "1", "0610 2350 - - - -", 1), row("9", 2, "76139", "0600 0010 - - - -", 2), row("9", 3, "1", "0600 0010 - - - -", 2),
]);
const sg = (s) => Date.parse(s + ":00+08:00");
const hm = (ms) => ms && new Date(ms + 8 * 3600e3).toISOString().slice(5, 16);
const times = runInNewContext(`const HOLIDAYS_2027=["2027-02-08"];${read("lastbus.js")};busTimes`, { fetch: async (u) => ({ ok: true, json: async () => files[u.match(/(\d\d)\.json/)[1]] }), Date });
await times.load("76139");

test("arrivals at the end of a route are not offered as a last bus", () => {
  assert.equal(files["75"]["75009"]["3"], "0505 2335 0515 2336 0515 2339");
  assert.equal(files["76"]["76999"], undefined);
});
test("a bus passing in both directions keeps the widest span, past midnight included", () => {
  assert.equal(files["76"]["76139"]["9"], "0600 0010 - - - -");
});
test("12.33 am belongs to the night before", () => {
  assert.equal(hm(times.lastSoon("76139", "3", sg("2027-01-04T23:50"))), "01-05T00:33"); // Monday night
  assert.equal(hm(times.lastSoon("76139", "3", sg("2027-01-05T00:20"))), "01-05T00:33");
  assert.equal(times.lastSoon("76139", "3", sg("2027-01-04T22:00")), null);
  assert.equal(times.lastSoon("76139", "3", sg("2027-01-05T01:30")), null);
});
test("Saturday, Sunday and holidays use their own times", () => {
  assert.equal(times.day(sg("2027-01-02T12:00")).type, 1);
  assert.equal(times.day(sg("2027-01-03T12:00")).type, 2);
  assert.equal(times.day(sg("2027-02-08T12:00")).type, 2); // Monday, Chinese New Year holiday
  assert.equal(times.day(sg("2027-01-04T01:00")).type, 2); // still Sunday night
  assert.equal(hm(times.lastSoon("76139", "20", sg("2027-01-03T21:30"))), "01-03T22:00");
});
test("finished lists evening buses that have gone, not morning-only ones or a late one still coming", () => {
  assert.deepEqual(Array.from(times.finished("76139", ["3"], sg("2027-01-04T23:30"))), ["20"]);
  assert.deepEqual(Array.from(times.finished("76139", ["3", "20"], sg("2027-01-04T23:30"))), []);
  assert.deepEqual(Array.from(times.finished("76139", [], sg("2027-01-04T14:00"))), []);
  assert.deepEqual(Array.from(times.finished("76139", [], sg("2027-01-05T02:00"))), ["3", "9", "20"]);
  assert.deepEqual(Array.from(times.finished("76139", [], sg("2027-01-05T04:00"))), []);
});
test("the first bus is the next one to start, tonight or tomorrow", () => {
  const a = times.nextFirst("76139", sg("2027-01-05T02:00"));
  assert.deepEqual([a.svc, hm(a.at)], ["3", "01-05T05:42"]);
  const b = times.nextFirst("76139", sg("2027-01-03T02:00")); // Saturday night, so Sunday times next
  assert.deepEqual([b.svc, hm(b.at)], ["3", "01-03T05:38"]);
  assert.equal(times.nextFirst("99999"), null);
});
