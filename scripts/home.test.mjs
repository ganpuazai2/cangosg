import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const load = (code, name, ctx = {}) => runInNewContext(`${code}\n${name}`, ctx);
const MIN = 60000;

test("the pill says when to leave, when to go and when it's too late", () => {
  const hint = load(cut("function leaveHint", "function updateDepartureHints"), "leaveHint");
  // bus in 10 min, 4 min walk, 1 min spare: leave at 5, last chance at 6
  const at = (now) => hint(5 * MIN, 6 * MIN, now * MIN)[1];
  assert.deepEqual([0, 3.5, 4.5, 5.5, 6.5].map(at), ["Leave in 5m", "Leave in 1m", "Go now", "Go now", "Too late"]);
});
test("far stops show a distance, never a silly walking time", () => {
  const code = `const AT_STOP_M = 50, WALK_M_PER_MIN = 75;${cut("function walkMins", "function stopCard")}`;
  const text = load(code, "walkText", { prefs: { walkTimes: { 11111: 7 } } });
  assert.equal(text({ code: "1", metres: 22300 }), "22.3 km away");
  assert.equal(text({ code: "1", metres: 118 }), "2 min walk");
  assert.equal(text({ code: "1", metres: 20 }), "You're here");
  assert.equal(text({ code: "1", metres: null }), "");
  assert.equal(text({ code: "11111", metres: 22300 }), "7 min walk");
});
test("Home lists nearby stops, then saved ones, without repeats", () => {
  const near = ["1", "2", "3", "4"].map((code) => ({ code, metres: 9 }));
  const ctx = { state: { nearby: near, picked: null }, favs: { stops: [{ code: "2", label: "Work" }, { code: "9" }] }, withDistance: (s) => s };
  const code = cut("const HOME_NEARBY", "function renderHome");
  const list = load(code, "homeStops", ctx)();
  assert.deepEqual(Array.from(list, (s) => s.code), ["1", "2", "3", "9"]);
  assert.equal(list[1].label, "Work");
  const shown = load(code, "shownStop", { ...ctx, state: { nearby: near, picked: { code: "7" } } })();
  assert.equal(shown.code, "7");
  assert.equal(load(code, "shownStop", { ...ctx, state: { nearby: [], picked: null }, favs: { stops: [] } })(), undefined);
});
test("search finds bus numbers and puts exact stop codes first", () => {
  const code = cut("function matchStops", "function setupSearch");
  const buses = load(code, "matchBuses"), stops = load(code, "matchStops");
  assert.deepEqual(Array.from(buses(["165", "65", "651", "6"], "65")), ["65", "651"]);
  assert.equal(buses(["65"], "65009").length, 0);
  assert.equal(buses(["65"], "orchard").length, 0);
  const all = [{ code: "65009", name: "Punggol Int", road: "Punggol Pl" }, { code: "76139", name: "Opp Century Sq", road: "Tampines Ave 5" }];
  assert.equal(stops(all, "76139")[0].name, "Opp Century Sq");
  assert.equal(stops(all, "tampines century").length, 1);
});
