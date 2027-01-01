import { stationKey } from "./_raptor.js";
// OneMap sometimes omits the EW/NE connection, even when both trains run.
// Split at the arriving platform. The onward query must route the interchange walk.
const OUTRAM = { EW: "1.2815273,103.8389844", NE: "1.2797397,103.8395135" };
const rides = it => it.legs.filter(l => l.mode !== "WALK");
const station = name => /^outram park\b/i.test(name || "");
const rail = (leg, line) => leg?.mode === "SUBWAY" && leg.route === line;

function direction(results) {
  for (const it of results) {
    const seq = rides(it);
    if (seq.length < 3) continue;
    const a = seq[0], b = seq.at(-1);
    if (rail(a, "EW") && rail(b, "NE") && Number(a.fromStopCode?.slice(2)) > 16) return ["EW","NE"];
    if (rail(a, "NE") && rail(b, "EW") && b.toLng != null && b.toLng < 103.8389844) return ["NE","EW"];
  }
}

export function clock(ms, arriveBy) {
  // Never round an onward departure down or an inbound arrival up.
  const minute = (arriveBy ? Math.floor : Math.ceil)(ms / 60000);
  const iso = new Date(minute * 60000 + 8 * 3600000).toISOString();
  return { date: iso.slice(5,10) + "-" + iso.slice(0,4), time: iso.slice(11,19) };
}

function direct(it, line, inbound) {
  const seq = rides(it);
  return seq.length === 1 && rail(seq[0],line) &&
    station(inbound ? seq[0].to : seq[0].from) &&
    !it.affected && Number.isFinite(it.start) && Number.isFinite(it.end) && it.end > it.start;
}

export async function viaOutram(results, from, to, base, avoid, search) {
  if (avoid.includes("EW") || avoid.includes("NE")) return null;
  const lines = direction(results);
  if (!lines || results.some(it => {
    const seq = rides(it);
    return seq.length === 2 && rail(seq[0],lines[0]) && rail(seq[1],lines[1]) && station(seq[0].to);
  })) return null;
  return viaStation(OUTRAM[lines[0]],from,to,base,search,
    (it,inbound)=>direct(it,lines[inbound ? 0 : 1],inbound));
}

export function viaProposal(proposal, from, to, base, search) {
  return viaStation(proposal.platform,from,to,base,search,(it,inbound)=>{
    const edge=inbound ? rides(it).at(-1) : rides(it)[0];
    return !it.affected && edge?.mode==="SUBWAY" && it.end>it.start &&
      stationKey(inbound ? edge.to : edge.from)===proposal.station;
  });
}

async function viaStation(platform,from,to,base,search,accept) {
  const reverseTime = base.arriveBy;
  const signal = AbortSignal.timeout(3500);
  const half = async (inbound, timing) => {
    const options = await search(inbound ? from : platform, inbound ? platform : to,
      {...base,...timing, mode:"RAIL",n:3,signal});
    return options.filter(it => accept(it,inbound));
  };
  // Search in the user's time direction, with at most two additional requests.
  const first = await half(!reverseTime, {});
  if (!first.length) return null;
  const anchor = reverseTime ? Math.max(...first.map(it => it.start)) : Math.min(...first.map(it => it.end));
  const second = await half(reverseTime,clock(anchor,reverseTime));
  const [incoming,outgoing] = reverseTime ? [second,first] : [first,second];
  let best = null;
  for (const a of incoming) for (const b of outgoing) {
    const gap = b.start - a.end;
    const walkMetres = a.walkMetres + b.walkMetres;
    if (gap < 0 || gap > 15*60000 || walkMetres > base.maxWalk) continue;
    const legs = [...a.legs,...b.legs];
    const incomingTrain = rides(a).at(-1), onwardTrain = rides(b)[0];
    if (incomingTrain.route===onwardTrain.route || !incomingTrain.end || !onwardTrain.start) continue;
    if (base.requestedAt && (reverseTime ? b.end>base.requestedAt : a.start<base.requestedAt)) continue;
    const walk = legs.slice(legs.indexOf(incomingTrain)+1,legs.indexOf(onwardTrain));
    // Reject shortcuts if the provider hasn't actually routed the platform walk.
    if (!walk.some(l => l.mode === "WALK" && l.metres > 0) ||
        onwardTrain.start - incomingTrain.end < 5*60000) continue;
    const minutes = Math.round((b.end - a.start)/60000);
    if (!best || (reverseTime ? a.start > best.start : b.end < best.end)) {
      best = {minutes,walkMetres,transfers:rides(a).length+rides(b).length-1,fare:null,start:a.start,end:b.end,
        affected:false,legs,interchangeWalkIncluded:true};
    }
  }
  return best;
}

// Keep an extra train option only when it improves at least one criterion.
// Compare within rail so a fast bus never hides an option on the Train tab.
export function usefulRail(candidate,results,base) {
  if (!candidate) return false;
  return !results.some(it=>{
    const seq=rides(it);
    if (it.affected || !seq.length || !seq.every(l=>l.mode==="SUBWAY")) return false;
    const timely=base.arriveBy ? it.end<=base.requestedAt && it.start>=candidate.start : it.end<=candidate.end;
    return timely && it.transfers<=candidate.transfers && it.walkMetres<=candidate.walkMetres;
  });
}

export function rankRoutes(results, fewer) {
  // Keep the best departure for an identical route, not whichever arrived first.
  const sorted = [...results].sort((a,b) => Number(a.affected)-Number(b.affected) ||
    (fewer ? a.transfers-b.transfers : 0) || a.minutes-b.minutes || a.transfers-b.transfers);
  const seen = new Set();
  return sorted.filter(it => {
    const key = JSON.stringify(rides(it).map(l => [l.mode,l.route,l.from,l.to]));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}