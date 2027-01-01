import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const { destinationOptions: options, niceName, nicePlace, stationQuery } = runInNewContext(source.slice(source.indexOf("const KEEP_CAPS"), source.indexOf("function autocomplete(")) + "\n({ destinationOptions, niceName, nicePlace, stationQuery })");
const hotel = { name:"Hilton Singapore Orchard", address:"333 Orchard Road Singapore 238867", lat:1.3020645, lng:103.8363409534 };
const alias = { ...hotel, lng:103.8363409537, address:"333A Orchard Road Singapore 238897" };

test("name search shows one hotel at the same pin regardless of order", () => {
  for (const list of [[hotel,alias],[alias,hotel]]) {
    const matches = options(list, "Hilton");
    assert.equal(matches.length, 1);
    assert.equal(matches[0], hotel);
    assert.equal(options(list, "238897")[0], alias);
    assert.equal(options(list, "333A Orchard")[0], alias);
  }
});
test("different venues and separate pins stay distinct", () => {
  assert.equal(options([hotel,{...hotel,name:"Mandarin Gallery"},{...hotel,lat:1.3021}], "Orchard").length, 3);
});
test("a station name finds the MRT station first", () => {
  assert.equal(stationQuery("bishan stn"), "bishan MRT station");
  assert.equal(stationQuery("Tampines station"), "Tampines MRT station");
  assert.equal(stationQuery("Bishan MRT stn"), "Bishan MRT station");
  assert.equal(stationQuery("bishan fire station"), "bishan fire station");
  assert.equal(stationQuery("Jurong Point"), "Jurong Point");
  const found = ["BISHAN 8", "BISHAN LOFT", "BISHAN MRT STATION"].map((name, i) => ({ name, address: "", lat: 1 + i, lng: 103 }));
  assert.deepEqual(Array.from(options(found, "bishan"), (p) => p.name), ["BISHAN MRT STATION", "BISHAN 8", "BISHAN LOFT"]);
});
test("names in capitals are calmed down, codes are kept", () => {
  assert.equal(niceName("BISHAN MRT STATION (NS17)"), "Bishan MRT Station (NS17)");
  assert.equal(niceName("KK WOMEN'S AND CHILDREN'S HOSPITAL"), "KK Women's and Children's Hospital");
  assert.equal(niceName("BLK 201A TAMPINES STREET 21"), "Blk 201A Tampines Street 21");
  assert.equal(niceName("Opp The JTC Summit"), "Opp The JTC Summit");
  assert.equal(nicePlace({ name: "BISHAN 8", address: "8 BISHAN PLACE BISHAN 8 SINGAPORE 579839" }).address, "8 Bishan Place · 579839");
});
test("no script finds its buttons by a label that gets translated", () => {
  const dir = new URL("../public/", import.meta.url);
  for (const f of readdirSync(dir).filter((n) => /\.m?js$/.test(n)))
    assert.doesNotMatch(readFileSync(new URL(f, dir), "utf8"), /querySelector(All)?\([^)]*\[aria-label=/, f);
});
