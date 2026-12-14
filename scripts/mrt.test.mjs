import {test} from "node:test";
import assert from "node:assert/strict";
import {isMrtJourney} from "../api/route.js";

const walk = {mode:"WALK"};
const mrt = {mode:"SUBWAY",route:"NS"};
test("MRT accepts station walks and train transfers", () => {
  assert.ok(isMrtJourney({legs:[walk,mrt,walk,{mode:"SUBWAY",route:"CC"},walk]}));
});
test("MRT excludes walks alone, buses and light rail", () => {
  for (const legs of [[],[walk],[mrt,{mode:"BUS"}],[mrt,{mode:"TRAM"}],[mrt,{mode:"SUBWAY",route:"BP"}]]) {
    assert.equal(isMrtJourney({legs}),false);
  }
});
