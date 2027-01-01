// First and last bus times, from LTA's timetable (written at deploy by scripts/build-stops.mjs).
// /times/76.json = { "76139": { "129": "0551 2334 0550 2334 0550 2334" } } = weekday, Saturday, Sunday and holidays
const busTimes = (() => {
  const DAY = 86400e3, TURN = 210; // a bus day runs from 3.30 am, so 12.20 am still belongs to the night before
  const files = {};
  async function load(code) {
    const k = String(code).slice(0, 2);
    files[k] ||= await fetch(`/times/${k}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    return files[k]?.[code] || {};
  }
  const get = (code) => files[String(code).slice(0, 2)]?.[code] || {};
  const mins = (t) => { const m = +t.slice(0, 2) * 60 + +t.slice(2); return m < TURN ? m + 1440 : m; };
  // midnight (Singapore) that starts the bus day, and which timetable it uses
  function day(now = Date.now()) {
    const d = new Date(Math.floor((now + 8 * 3600e3 - TURN * 60000) / DAY) * DAY);
    const w = d.getUTCDay();
    return { start: d.getTime() - 8 * 3600e3, type: w === 0 || HOLIDAYS_2027.includes(d.toISOString().slice(0, 10)) ? 2 : w === 6 ? 1 : 0 };
  }
  function on(entry, { start, type }) {
    const [first, last] = (entry || "").split(" ").slice(type * 2, type * 2 + 2);
    return /^\d{4}$/.test(first) && /^\d{4}$/.test(last) ? { first: start + mins(first) * 60000, last: start + mins(last) * 60000 } : null;
  }
  // the last bus, once it is less than an hour away
  function lastSoon(code, svc, now = Date.now()) {
    const t = on(get(code)[svc], day(now));
    return t && t.last - now < 3600e3 && now - t.last < 10 * 60000 ? t.last : null;
  }
  const sort = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  // evening services whose last bus has gone and that have nothing on the way
  function finished(code, running, now = Date.now()) {
    const d = day(now);
    return Object.entries(get(code)).filter(([svc, e]) => {
      const t = on(e, d);
      return t && t.last >= d.start + 19 * 3600e3 && now > t.last + 5 * 60000 && !running.includes(svc);
    }).map(([svc]) => svc).sort(sort);
  }
  function nextFirst(code, now = Date.now()) {
    const d = day(now), all = [d, day(now + DAY)].flatMap((x) => Object.entries(get(code)).map(([svc, e]) => ({ svc, at: on(e, x)?.first })));
    return all.filter((x) => x.at > now).sort((a, b) => a.at - b.at || sort(a.svc, b.svc))[0] || null;
  }
  function table(code, type, now = Date.now()) {
    const d = { ...day(now), type };
    return Object.entries(get(code)).map(([svc, e]) => ({ svc, ...on(e, d) })).sort((a, b) => sort(a.svc, b.svc));
  }
  return { load, get, day, lastSoon, finished, nextFirst, table };
})();
