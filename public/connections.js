// Timetable durations remain estimates, even when boarding times come from LTA.
function connectionChecks(legs, arrivals, now, buffer, live) {
  const minute = 60000;
  let ready = live ? now : legs[0]?.start;
  let riding = false;
  const checks = [];
  for (const leg of legs) {
    if (!Number.isFinite(ready)) break;
    const duration = leg.end > leg.start && leg.start > 0 ? leg.end - leg.start : leg.minutes * minute;
    if (leg.mode === "WALK") { ready += duration; continue; }
    const data = live && leg.mode === "BUS" && arrivals[leg.fromStopCode];
    const fresh = data && !data._stale && now - data.ts < minute && now >= data.ts - 5000;
    const service = fresh && data.services?.find(s => s.service === leg.route);
    const buses = (service?.next || []).filter(b => Number.isFinite(b.at) && b.at >= now).sort((a,b)=>a.at-b.at);
    const options = buses.filter(b => b.at >= ready);
    const comfortable = options.find(b => b.at >= ready + buffer * minute);
    const chosen = comfortable || options[0];
    const hasTimes = buses.length > 0;
    const depart = chosen?.at ?? (!hasTimes && leg.start > 0 ? leg.start : null);
    const slack = depart == null ? null : Math.floor((depart-ready)/minute);
    checks.push({
      route:leg.route, mode:leg.mode, stop:leg.from, transfer:riding, ready, depart, slack,
      tight:slack != null && slack < buffer,
      skipped:comfortable && comfortable !== options[0] ? options[0].at : null,
      next:chosen ? options.find(b=>b.at>depart)?.at : null,
      source:chosen?.live ? "Live bus" : chosen ? "Scheduled bus" : "Timetable"
    });
    if (depart == null || depart < ready) break;
    ready = depart + duration;
    riding = true;
  }
  if (checks.length && checks.at(-1).slack != null && checks.at(-1).slack >= 0 &&
      Number.isFinite(ready) && checks.length === legs.filter(l => l.mode !== "WALK").length) {
    checks.at(-1).arrival = ready;
  }
  return checks;
}
// Shift scheduled stop offsets with the selected departures, keeping the original
// itinerary intact so another buffer can be compared against the same plan.
function rideEstimate(it, checks, now) {
  if (!checks?.at(-1)?.arrival || !checks.some(c => c.source === "Live bus")) return it;
  if (checks[0].depart < now || checks.length !== it.legs.filter(l=>l.mode!=="WALK").length) return it;
  let cursor = now, index = 0;
  const legs = it.legs.map(leg => {
    const start = leg.mode === "WALK" ? cursor : checks[index++].depart;
    const duration = leg.end > leg.start && leg.start > 0 ? leg.end-leg.start : leg.minutes*60000;
    const shift = leg.start ? start-leg.start : 0;
    const stopList = leg.stopList?.map(stop=>({...stop,t:stop.t ? stop.t+shift : null}));
    cursor = start + duration;
    return {...leg, start, end:cursor, stopList};
  });
  return {...it,legs,start:now,end:cursor,minutes:Math.ceil((cursor-now)/60000),adjusted:true};
}
