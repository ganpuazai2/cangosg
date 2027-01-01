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