// Compare independently requested services. A partial outage shouldn't erase
// routes that another mode successfully returned.
export async function collectOptions(only, search, isMrt) {
  const modes = only==="bus" ? ["BUS"] : only==="mrt" ? ["RAIL"] : ["TRANSIT","RAIL","BUS"];
  const batches = await Promise.allSettled(modes.map(async mode => {
    const list = await search(mode);
    if (mode==="RAIL") return list.filter(isMrt);
    if (mode==="BUS") return list.filter(it => it.legs?.some(l=>l.mode==="BUS") &&
      it.legs.every(l=>l.mode==="BUS" || l.mode==="WALK"));
    return list;
  }));
  const raw = batches.flatMap(batch => batch.status==="fulfilled" ? batch.value : []);
  const failures = batches.filter(batch=>batch.status==="rejected");
  if (!raw.length && failures.length) throw failures[0].reason;
  return {raw,partial:failures.length>0};
}

// OneMap ignores its arriveBy setting and always plans from the given time. Learn the trip
// length from one search, then work back from the deadline and keep the trips that make it.
export async function beforeDeadline(deadline, ask, now = Date.now()) {
  const probe = await ask(deadline);
  const spans = probe.length ? probe.map(it => it.endTime - deadline) : [3600000];
  const starts = [Math.min(...spans) + 3 * 60000, Math.max(...spans) + 12 * 60000]
    .map(back => Math.max(now, deadline - back));
  const found = (await Promise.all([...new Set(starts)].map(ask))).flat();
  const onTime = found.filter(it => it.endTime <= deadline);
  return onTime.length ? onTime : found.length ? found : probe;
}
