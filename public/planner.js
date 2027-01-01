// A departure search minimises arrival time, including the wait before leaving.
// An arrive-by search maximises departure time while meeting the deadline.
const routePlanner = (() => {
  function mode(it) {
    const rides = it.legs.filter(l => l.mode !== "WALK");
    if (!rides.length) return "walk";
    if (rides.every(l => l.mode === "BUS")) return "bus";
    if (rides.every(l => l.mode === "SUBWAY" && !/^(BP|SE|SW|PE|PW|STC|PTC)(?:\d|$)/i.test(l.route || l.fromStopCode || ""))) return "mrt";
    return "mixed";
  }

  function breakdown(it) {
    let walking = 0, riding = 0;
    for (const leg of it.legs) {
      const duration = leg.start && leg.end > leg.start ? (leg.end-leg.start)/60000 : leg.minutes;
      if (leg.mode === "WALK") walking += duration;
      else riding += duration;
    }
    const walk = Math.min(it.minutes, Math.round(walking));
    const ride = Math.min(it.minutes-walk, Math.round(riding));
    return {walk,ride,wait:it.minutes-walk-ride};
  }

  function ranked(pool, only, when, deadline, order) {
    const arrive = when === "arrive";
    const late = it => !!(arrive && deadline && it.end > deadline);
    const compare = (a,b) => {
      const byTime = arrive && !late(a) && !late(b) && a.start && b.start
        ? b.start-a.start : a.end && b.end ? a.end-b.end : a.minutes-b.minutes;
      return Number(late(a))-Number(late(b)) || Number(!!a.affected)-Number(!!b.affected) ||
        (order==="changes" ? a.transfers-b.transfers : order==="walk" ? a.walkMetres-b.walkMetres : 0) ||
        byTime || a.transfers-b.transfers || a.minutes-b.minutes || a.walkMetres-b.walkMetres;
    };
    const candidates = pool.filter(it => only==="any" || only===mode(it)).sort(compare);
    const seen = new Set();
    return candidates.filter(it => {
      const key = JSON.stringify(it.legs.filter(l=>l.mode!=="WALK").map(l=>[l.mode,l.route,l.from,l.to]));
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  // The timetable starts at the first leg. Include time before that step
  // when comparing routes from a common departure time.
  function elapsed(it, reference) {
    if (!reference || !it.start || !it.end || reference >= it.start) return it.minutes;
    return Math.max(it.minutes, Math.ceil((it.end-reference)/60000));
  }

  function badges(its, when, deadline, order) {
    const eligible = its.filter(it => !it.affected && (!deadline || it.end <= deadline));
    const labels = new Map();
    if (eligible.length < 2) return labels;
    const time = when === "arrive" ? "Latest departure" : "Earliest arrival";
    const priorities = [order, "time", "changes", "walk"];
    for (const key of new Set(priorities)) {
      const winner = ranked(eligible,"any",when,deadline,key)[0];
      const score = it => key==="walk" ? it.walkMetres : key==="changes" ? it.transfers
        : when==="arrive" ? -it.start : it.end;
      if (!winner || labels.has(winner) || !eligible.some(it=>score(it)>score(winner))) continue;
      labels.set(winner, key==="walk" ? "Least walking" : key==="changes"
        ? winner.transfers===0 ? "Direct" : "Fewest transfers" : time);
    }
    return labels;
  }
  // Network chunks can split a UTF-8 station name or contain both messages.
  async function* messages(body) {
    const reader=body.getReader(), decoder=new TextDecoder();
    let pending="";
    try {
      while (true) {
        const {value,done}=await reader.read();
        pending+=decoder.decode(value,{stream:!done});
        const lines=pending.split("\n");
        pending=lines.pop();
        for (const line of lines) if (line.trim()) yield JSON.parse(line);
        if (done) break;
      }
      if (pending.trim()) yield JSON.parse(pending);
    } finally { reader.releaseLock(); }
  }

  function improvement(plan, only, extra) {
    if (!extra || extra.affected || (plan.deadline && extra.end>plan.deadline)) return null;
    const {when,deadline,order,its}=plan;
    const next=ranked([...plan.pool,extra],only,when,deadline,order);
    if (next[0]!==extra) return null;
    const previous=its[0];
    if (!previous) return {next};
    const arrive=when==="arrive";
    if (previous.affected || (deadline && previous.end>deadline)) return {next,label:"New route available"};
    if (order==="walk" && extra.walkMetres<previous.walkMetres) return {next,label:"Less walking"};
    if (order==="changes" && extra.transfers<previous.transfers) return {next,label:"Fewer transfers"};
    const minutes=Math.floor((arrive ? extra.start-previous.start : previous.end-extra.end)/60000);
    if (minutes>=1) return {next,label:arrive ? "Leave "+minutes+" min later" : "Arrive "+minutes+" min earlier"};
    return null;
  }
  return {ranked,breakdown,mode,elapsed,badges,messages,improvement};
})();
