import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { observedRail, propose } from "./_raptor.js";

let timetable;
export function railProposal(results,base,avoid,fewer) {
  try {
    if (timetable===undefined) {
      timetable=null;
      try {
        timetable=JSON.parse(gunzipSync(readFileSync(new URL("./_rail.gz",import.meta.url))).toString());
      } catch { /* A local preview can run without a deployment build. */ }
    }
    const find = network=>propose(network,results,base.requestedAt,base.arriveBy,avoid,fewer);
    return (timetable && find(timetable)) || find(observedRail(results,base.requestedAt));
  } catch {
    // This optional search must never prevent normal routing.
    return null;
  }
}
