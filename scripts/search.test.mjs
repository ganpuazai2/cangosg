import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const options = runInNewContext(source.slice(source.indexOf("function destinationOptions"), source.indexOf("function autocomplete(")) + "\ndestinationOptions");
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
