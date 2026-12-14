"use strict";

// Pure calculation: never count down cached, expired or timetable-only predictions.
function departureFocus({ data, service, walk, margin, now, target, online, unreliable }) {
  if (!online || data?._stale) return {pause:"Offline", note:"Reconnect to check live arrivals."};
  if (!data || !Number.isFinite(data.ts) || data.ts > now+5000 || now-data.ts >= 60000)
    return {pause:"Timing paused",note:"Waiting for a fresh arrival estimate."};
  if (unreliable) return {pause:"Timing unstable",note:"The feed looks unreliable. Check again shortly."};
  if (walk == null) return {pause:"Set walk time",note:"Choose how long it takes to reach this stop."};
  const times = (data.services?.find(s => s.service===service)?.next || [])
    .filter(b=>b.live && Number.isFinite(b.at) && b.at > now).map(b=>b.at).sort((a,b)=>a-b);
  if (!times.length) return {pause:"No live bus",note:"No live prediction for this service right now."};
  const minute = 60000;
  const needed = (walk + margin)*minute;
  // The feed has no unique bus ID. Match the closest ETA within two minutes
  // so the clock can reach zero without silently jumping to another bus.
  const nearest = times.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a);
  const held = target && Math.abs(nearest-target)<=2*minute && nearest>=now+walk*minute;
  const at = held ? nearest : times.find(t=>t>=now+needed);
  if (!at) return {pause:"Too close",note:"No live arrival fits your walk and extra time yet."};
  return {at, leave:at-needed, next:times.find(t=>t>at), skipped:at!==times[0]};
}

let focusSession = null;
const focusView = $("focusView");
$("focusStop").onclick = () => { if (state.activeStop) openFocus(state.activeStop); };
$("focusClose").onclick = () => focusView.close();

function openFocus(stop, service) {
  if (focusSession) return;
  const auto = Number.isFinite(stop.metres) && stop.metres < 1500 ? Math.max(1, Math.ceil(stop.metres/WALK_M_PER_MIN)) : null;
  const session = focusSession = {stop,service:service || prefs.focusServices?.[stop.code],auto,margin:prefs.buffer || 1};
  $("focusName").textContent = stop.label || stop.name;
  $("focusRoad").textContent = [stop.code,stop.road].filter(Boolean).join(" · ");
  $("focusServices").replaceChildren();
  $("focusWalk").replaceChildren(new Option(auto ? "Auto · "+auto+" min" : "Select…",""),
    new Option("At stop","0"), ...Array.from({length:30},(_,i)=>new Option((i+1)+" min",i+1)));
  $("focusWalk").value = prefs.walkTimes?.[stop.code] ?? "";
  $("focusMargin").value = session.margin;
  $("focusWalk").onchange = $("focusMargin").onchange = () => {
    session.margin=Number($("focusMargin").value);
    session.target=null;
    session.span=null;
    renderFocus(session);
  };
  $("focusRefresh").onclick = () => pollFocus(session);
  $("focusAlerts").open=false;
  $("alarmMessage").textContent="";
  focusView.showModal();
  focusView.scrollTop=0;
  renderFocus(session);
  pollFocus(session);
  session.tick=setInterval(()=>renderFocus(session),1000);
  session.poll=setInterval(()=>pollFocus(session),25000);
  keepFocusAwake(session);
}

async function keepFocusAwake(s) {
  if (!navigator.wakeLock || document.hidden || s.lock || s.requesting) return;
  s.requesting=true;
  try {
    const lock=await navigator.wakeLock.request("screen");
    if (focusSession!==s) { await lock.release(); return; }
    s.lock=lock;
    lock.addEventListener("release",()=>{ if (s.lock===lock) s.lock=null; });
  } catch {} finally { s.requesting=false; }
}

function selectFocusService(s,service) {
  s.service=service;
  s.target=null;
  s.span=null;
  prefs.focusServices ||= {};
  prefs.focusServices[s.stop.code]=service;
  savePrefs();
  for (const btn of $("focusServices").children) btn.setAttribute("aria-pressed", String(btn.textContent===service));
  renderFocus(s);
}

async function pollFocus(s) {
  if (s!==focusSession || s.pending || document.hidden) return;
  if (!navigator.onLine) { renderFocus(s); return; }
  s.pending=true;
  $("focusRefresh").disabled=true;
  try {
    const d=await api("/api/arrivals?stop="+s.stop.code);
    if(s!==focusSession) return;
    s.data=d;
    const list=d.services || [];
    const numbers=list.map(row=>row.service);
    if(!s.service) {
      const pinned=numbers.find(n=>isPinned(s.stop.code,n));
      const now=Date.now();
      const walk=$("focusWalk").value==="" ? s.auto : Number($("focusWalk").value);
      const reachable=numbers.map(service=>({
        service, at:departureFocus({data:d, service, walk:walk??0, margin:s.margin,
          now, online:true, unreliable:isUnstable(s.stop.code,service)}).at
      })).filter(row=>row.at).sort((a,b)=>a.at-b.at);
      s.service=pinned || reachable[0]?.service || list.find(row=>row.next.some(b=>b.live))?.service || numbers[0];
    }
    if(s.service && !numbers.includes(s.service)) numbers.unshift(s.service);
    const group=$("focusServices");
    if (numbers.join(",")!==s.order) {
      s.order=numbers.join(",");
      group.replaceChildren(...numbers.map(n=>{
        const btn=document.createElement("button");
        btn.textContent=n;
        btn.setAttribute("aria-pressed",String(n===s.service));
        btn.onclick=()=>selectFocusService(s,n);
        return btn;
      }));
      const active=group.querySelector('[aria-pressed="true"]');
      if (active) group.scrollLeft=active.offsetLeft-group.offsetLeft-10;
    }
  } catch { s.data=null; }
  finally {
    if (s===focusSession) {
      s.pending=false;
      $("focusRefresh").disabled=false;
      renderFocus(s);
    }
  }
}

function renderFocus(s) {
  if (focusSession!==s || document.hidden) return;
  const now=Date.now(), service=s.service;
  const walk=$("focusWalk").value==="" ? s.auto : Number($("focusWalk").value);
  const result=departureFocus({...s,walk,now,online:navigator.onLine,
    unreliable:state.feedDown || isUnstable(s.stop.code,service)});
  document.dispatchEvent(new Event("focus-tick"));
  const age=s.data?.ts ? Math.max(0,Math.floor((now-s.data.ts)/1000)) : null;
  const show=(id,text)=>{if($(id).textContent!==text) $(id).textContent=text;};
  show("focusService",service ? "BUS "+service : "CANGO SG");
  show("focusFresh",s.pending ? "Checking arrivals…" : !navigator.onLine || s.data?._stale ? "Offline" :
    age==null ? "No recent data" : "Updated "+age+"s ago");
  if(result.pause){
    focusView.dataset.phase="pause";
    show("focusLabel",result.pause);
    show("focusClock","– –");
    show("focusLeave","Countdown paused");
    show("focusNote",result.note);
    $("focusArc").style.strokeDashoffset="100";
    return;
  }
  const seconds=Math.max(0,Math.ceil((result.leave-now)/1000));
  if (!s.target || Math.abs(s.target-result.at)>120000) s.span=Math.max(1,seconds);
  s.target=result.at;
  const pad=n=>String(n).padStart(2,"0");
  focusView.dataset.phase=seconds ? "wait" : "go";
  show("focusLabel",seconds ? "Leave in" : walk ? "Leave now" : "Get ready");
  show("focusClock",pad(Math.floor(seconds/60))+":"+pad(seconds%60));
  show("focusLeave","Live bus ~"+sgTime(result.at));
  show("focusNote",(result.skipped ? "Earlier bus too close. " : "") +
    (seconds ? "Leave by "+sgTime(result.leave)+". " : "Your extra time is running down. ") +
    (result.next ? "Next bus ~"+sgTime(result.next)+"." : ""));
  $("focusArc").style.strokeDashoffset=String(100-100*Math.min(1,seconds/s.span));
}

focusView.addEventListener("close",()=>{
  const s=focusSession;
  focusSession=null;
  clearInterval(s.tick);
  clearInterval(s.poll);
  s.lock?.release().catch(()=>{});
});
window.addEventListener("offline",()=>{if(focusSession) renderFocus(focusSession);});
window.addEventListener("online",()=>{if(focusSession) pollFocus(focusSession);});
document.addEventListener("visibilitychange",()=>{
  if (focusSession && !document.hidden) {
    renderFocus(focusSession);
    pollFocus(focusSession);
    keepFocusAwake(focusSession);
  }
});