// Turns LTA BusRoutes rows into { "76": { "76139": { "129": "0551 2334 0550 2334 0550 2334" } } }
const KEYS = ["WD_FirstBus", "WD_LastBus", "SAT_FirstBus", "SAT_LastBus", "SUN_FirstBus", "SUN_LastBus"];
const late = (t) => (t < "0330" ? +t + 2400 : +t); // 0020 comes after 2359

export function packTimes(rows) {
  // At the end of a route the times are arrivals. Nobody can board those, so leave them out.
  const end = {}, files = {};
  for (const r of rows) {
    const k = `${r.ServiceNo}|${r.Direction}`;
    end[k] = Math.max(end[k] || 0, r.StopSequence);
  }
  for (const r of rows) {
    if (r.StopSequence === end[`${r.ServiceNo}|${r.Direction}`] || !/^\d{5}$/.test(r.BusStopCode)) continue;
    const times = KEYS.map((k) => (/^\d{4}$/.test(r[k]) ? r[k] : "-"));
    if (times.every((t) => t === "-")) continue;
    const stop = ((files[r.BusStopCode.slice(0, 2)] ||= {})[r.BusStopCode] ||= {});
    const old = stop[r.ServiceNo]?.split(" ");
    // shortcut: a service passing twice keeps its earliest first and latest last bus; split by direction if anyone reports a wrong time
    stop[r.ServiceNo] = times.map((t, i) => {
      const o = old?.[i];
      if (!o || o === "-") return t;
      if (t === "-") return o;
      return (i % 2 ? late(t) > late(o) : late(t) < late(o)) ? t : o;
    }).join(" ");
  }
  return files;
}
