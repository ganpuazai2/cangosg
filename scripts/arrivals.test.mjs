import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("arrivals say where each bus ends and spot loops", async () => {
  process.env.LTA_ACCOUNT_KEY ||= "test";
  const bus = (OriginCode, DestinationCode) => ({ OriginCode, DestinationCode, EstimatedArrival: new Date(Date.now() + 3e5).toISOString(), Monitored: 1, Load: "SEA", Type: "DD" });
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ Services: [
    { ServiceNo: "65", NextBus: bus("14009", "75009") }, { ServiceNo: "292", NextBus: bus("75009", "75009") }, { ServiceNo: "9", NextBus: {} },
  ] }));
  try {
    const { default: handler } = await import("../api/arrivals.js");
    let body = "";
    const res = { setHeader() {}, status() { return res; }, json(d) { body = d; }, send(d) { body = d; }, end(d) { body = d; }, writeHead() { return res; } };
    await handler({ query: { stop: "76139" }, headers: {} }, res);
    const { services } = typeof body === "string" ? JSON.parse(body) : body;
    assert.deepEqual(services.map((s) => [s.service, s.dest, s.loop]), [["9", "", false], ["65", "75009", false], ["292", "75009", true]]);
  } finally { globalThis.fetch = real; }
});
test("headsigns read naturally and stay quiet when unknown", () => {
  const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  const from = source.indexOf("function headsign"), code = source.slice(from, source.indexOf("async function findNearby", from));
  const headsign = runInNewContext(`${code}\nheadsign`, { stopsData: [{ code: "75009", name: "Tampines Int" }] });
  const at = { code: "76139" };
  assert.equal(headsign({ dest: "75009" }, at), "to Tampines Int");
  assert.equal(headsign({ dest: "75009", loop: true }, at), "Loop, back to Tampines Int");
  assert.equal(headsign({ dest: "75009" }, { code: "75009" }), "Ends here");
  assert.equal(headsign({ dest: "99999" }, at), "");
  assert.equal(headsign({}, at), "");
});
