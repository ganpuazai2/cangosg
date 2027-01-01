import {assess} from "./departure.mjs";

const el=id=>document.getElementById(id);
const msg=text=>{ el("alarmMessage").textContent=text; if(el("focusView").open && text)el("alarmMessage").scrollIntoView({block:"nearest"}); };
const storage="cango.departure.device";
let config,active,local,busy=false,context;
function deviceId(){
  let id=localStorage.getItem(storage);
  if(!id){
    id=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
    localStorage.setItem(storage,id);
  }
  return id;
}
async function request(action,params={}){
  const opts=action?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,device:deviceId(),...params})}:{};
  const r=await fetch("/api/departures",{...opts,cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error("Couldn’t update alerts. Check the connection and try again.");
  return r.json();
}
const pushHint=el("testHint").textContent;
function backgroundReady(){
  return !!(config?.publicKey && config.scheduled!==false && window.PushManager && navigator.serviceWorker && window.Notification && Notification.permission!=="denied");
}
function display(){
  const push=backgroundReady();
  el("enableAlarm").hidden=!push;
  el("alarmRepeat").closest("label").hidden=!push;
  if(!push)el("alarmRepeat").value="once";
  for(const id of ["hubTest","focusTest"])el(id).textContent=push?"Send a test notification":"Try sound & vibration";
  el("testHint").textContent=push?pushHint:"This sample plays on this page. Sound and vibration depend on your device settings.";
  el("localAlarm").textContent=local?"Update on-screen alert":"Start on-screen alert";
  const enabled=active?.active || !!local;
  el("alarmState").textContent=active?.active?active.clock?"Weekdays":"On":local?"Open only":"Off";
  el("manageAlarm").hidden=!active?.active;
  el("alertHub").hidden=!!active?.active;
  el("hubTest").disabled=busy;
  el("focusTest").disabled=busy;
  el("cancelAlarm").hidden=!enabled;
  el("enableAlarm").textContent=active?.active?"Replace background alert":"Enable background alerts";
  el("enableAlarm").disabled=busy;
  el("cancelAlarm").disabled=busy;
  el("localAlarm").hidden=active?.active || el("alarmRepeat").value==="weekday";
  el("localAlarm").disabled=busy;
  el("alarmTimeRow").hidden=el("alarmRepeat").value!=="weekday";
  if(active?.active){
    const description="Bus "+active.service+" · Stop "+active.stop+" · "+(active.clock?"Weekdays "+active.clock+" SGT":"This trip");
    el("manageAlarm").textContent="Alerts · "+description+" ›";
    el("alertHelp").textContent=description+" · "+active.walk+" min walk + "+active.margin+" min extra. Changes apply when you replace the alert.";
  }else{
    el("alertHelp").textContent="Get a heads-up five minutes before leaving, major timing changes and a departure reminder.";
  }
  el("alarmPrivacy").textContent=!push?"Keep Focus mode visible for up to one hour. Alerts pause if you switch apps or lock your screen.":"Background alerts store your push subscription, stop, bus and timing settings. One alert per browser, up to one hour per window."+
    (config?.local?" Local preview requires this computer and its server to stay running.":"");
}
function settings(){
  const s=focusSession;
  const walk=el("focusWalk").value===""?s.auto:Number(el("focusWalk").value);
  if(!s.service || walk==null || walk>30)throw new Error("Choose a bus and a walking time first.");
  const clock=el("alarmRepeat").value==="weekday"?el("alarmTime").value:null;
  if(clock==="")throw new Error("Choose a weekday start time.");
  return {stop:s.stop.code,service:s.service,walk,margin:s.margin,clock};
}
function permission(){
  if(!("Notification" in window))return Promise.resolve("unsupported");
  return Notification.permission==="default"?Notification.requestPermission():Promise.resolve(Notification.permission);
}
async function syncStatus(){
  if(busy || !navigator.onLine || !active?.active)return;
  const saved=active;
  try{
    const status=await request("status");
    if(active===saved && !busy){active=status;display();}
  }catch{}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncStatus();});
setInterval(()=>{if(!document.hidden)syncStatus();},300000);
async function setup(){
  try{
    if(localStorage.getItem(storage))active=await request("status");
  }catch{}
  display();
}
let loading;
async function checkConfig(){
  if(!loading)loading=request().then(d=>{config=d;}).catch(()=>{config=null;}).finally(()=>{loading=null;});
  await loading;
  display();
}
function deviceHint(){
  if(!config?.publicKey || config.scheduled===false)return "Keep Focus mode visible. Alerts pause if you switch apps or lock your screen.";
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  if(apple && !navigator.standalone && !matchMedia("(display-mode: standalone)").matches)
    return "On iPhone or iPad, tap Share → Add to Home Screen, then open CanGo from there.";
  if(!("PushManager" in window) || !navigator.serviceWorker || !("Notification" in window))
    return "Push isn’t supported here. Keep Focus mode open for on-screen alerts.";
  if(Notification.permission==="denied")return "Notifications are blocked. Allow them in your browser and device settings to receive background alerts.";
  if(!config?.publicKey || config.scheduled===false)return "Background delivery is unavailable. Use Alert while open in Focus mode.";
  return config.local?"Preview only. Keep the server running on this computer.":"Allow notifications when prompted. You can manage alerts from Home.";
}
async function subscribe(report){
    if(!("PushManager" in window) || !navigator.serviceWorker || !("Notification" in window))
      throw new Error("Push isn't available here. On iPhone, add CanGo to the Home Screen and open it there.");
    if(!config?.publicKey){
      config=await request().catch(()=>null);
      throw new Error(config?"Ready. Tap again to grant permission.":"Background delivery isn’t configured here. Try Alert while open.");
    }
    if(config.scheduled===false){
      config=await request();
      throw new Error(config.scheduled?"Ready. Tap again to enable alerts.":"Background checks aren't running. Use Alert while open.");
    }
    if(await permission()!=="granted")throw new Error("Notifications are off. Allow them in browser settings or use Alert while open.");
    report("Connecting to push service…");
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error("Service worker not ready. Reload and try again.")),10000))]);
    const subscription=await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:config.publicKey});

    return subscription;
}
function introMessage(text){el("introStatus").textContent=text;}
function playSignal(){
    navigator.vibrate?.([200,120,200]);
    if(context?.state==="running"){
      const tone=context.createOscillator(),gain=context.createGain();
      tone.frequency.value=620;
      gain.gain.value=.12;
      gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.65);
      tone.connect(gain).connect(context.destination);
      tone.start();tone.stop(context.currentTime+.65);
    }
}
async function sendTest(report){
  if(busy)return;
  if(!backgroundReady()){
    try{
      context ||= new AudioContext();
      await context.resume();
      playSignal();
      report("Sample alert · Leave in 5 minutes for bus 156.");
    }catch{report("Sound unavailable. You can still see alerts in Focus mode.");}
    return;
  }
  busy=true;display();
  try{
    const subscription=await subscribe(report);
    await request("test",{subscription:subscription.toJSON()});
    report("Test queued. Switch apps now. Allow up to two minutes. Your trip alerts haven’t changed.");
  }catch(e){report(e.message || "Unable to send this test.");}
  finally{busy=false;display();}
}
const intro=el("alertIntro");
function dismissIntro(){
  if(intro.open)intro.close();
}
intro.querySelector('[aria-label="Close alerts"]').onclick=dismissIntro;
el("dismissAlerts")?.addEventListener("click",dismissIntro);
intro.addEventListener("click",event=>{
  if(event.target!==intro)return;
  const box=intro.getBoundingClientRect();
  if(event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom)dismissIntro();
});
intro.addEventListener("keydown",event=>{
  if(event.key==="Escape"){event.preventDefault();dismissIntro();}
});
el("alertHub").onclick=async()=>{
  introMessage("");
  el("deviceGuide").textContent="Checking background delivery…";
  if(!intro.open)intro.showModal();
  intro.scrollTop=0;
  await checkConfig();
  el("deviceGuide").textContent=deviceHint();
};
el("focusAlerts").ontoggle=async()=>{
  if(!el("focusAlerts").open)return;
  await checkConfig();
  if(config?.publicKey && config.scheduled!==false && !backgroundReady())
    msg(deviceHint());
};
el("hubTest").onclick=()=>sendTest(introMessage);
el("focusTest").onclick=()=>sendTest(text=>{msg(text);el("alarmMessage").scrollIntoView({block:"nearest"});});
el("stopAlarm").onclick=()=>{
  if(!state.activeStop)return;
  openFocus(state.activeStop);
  el("focusAlerts").open=true;
};
el("alarmPick").onclick=()=>{
  el("alertIntro").close();
  el("stopQuery").dataset.pick="alarm";
  el("stopQuery").placeholder="Search for your alert stop";
  openSheet("searchSheet");
};
document.addEventListener("click",e=>{
  if(el("stopQuery").dataset.pick && !e.target.closest("#finder,#alarmPick")){
    delete el("stopQuery").dataset.pick;
    el("stopQuery").placeholder="Bus stop, bus number or place";
  }
});
function testReceived(){
  if(!el("alertIntro").open && !focusSession)el("alertHub").click();
  const confirm="Test received. Background notifications reached this device.";
  if(focusSession)msg(confirm);else introMessage(confirm);
}
if(new URLSearchParams(location.search).get("alertTest")==="received"){
  history.replaceState(null,"",location.pathname);
  testReceived();
}
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==="test-received")testReceived();});

el("alarmRepeat").onchange=display;
el("enableAlarm").onclick=async()=>{
  if(busy)return;
  busy=true;
  display();
  try{
    const options=settings();
    const subscription=await subscribe(msg);
    active=await request("save",{...options,subscription:subscription.toJSON()});
    local=null;
    el("focusAlerts").open=false;
    msg("Alerts saved for bus "+options.service+(options.clock?" on weekdays at "+options.clock+" SGT.":" for this trip.")+(config.local?" Keep the preview server running.":""));
  }catch(error){msg(error.message || "Push unavailable. Try Alert while open.");}
  finally{busy=false;display();}
};
el("cancelAlarm").onclick=async()=>{
  if(busy)return;
  busy=true;
  display();
  try{
    if(active?.active)active=await request("cancel");
    local=null;
    msg("Departure alerts are off.");
  }catch(error){msg("Couldn't confirm cancellation. Check your connection and retry.");}
  finally{busy=false;display();}
};
el("localAlarm").onclick=()=>{
  try{
    const selected=settings();
    local={...selected,end:Date.now()+3600000};
    try{
      context ||= new AudioContext();
      context.resume().catch(()=>{});
    }catch{}
    el("focusAlerts").open=false;
    msg("On-screen alerts on. Keep Focus mode open and visible.");
    display();
  }catch(error){msg(error.message);}
};
function localTick(){
  if(!local || !focusSession || document.hidden)return;
  const current=focusSession;
  const walk=el("focusWalk").value===""?current.auto:Number(el("focusWalk").value);
  if(local.end<=Date.now() || current.service!==local.service || walk!==local.walk || current.margin!==local.margin){
    local=null;
    msg("On-screen alert ended. Enable it again for these settings.");
    display();
    return;
  }
  if(!navigator.onLine || state.feedDown || isUnstable(local.stop,local.service))return;
  const result=assess(local,current.data,Date.now());
  if(!result)return;
  Object.assign(local,result.patch);
  if(result.message){
    msg(result.message.title+" · "+result.message.body);
    playSignal();
    if(local.done)local=null;
    display();
  }
}
document.addEventListener("focus-tick",localTick);
el("focusView").addEventListener("close",()=>{local=null;display();});
async function openAlert(data,manage=false){
  const stop=(await getStops()).find(s=>s.code===data.stop);
  if(!stop)return;
  if(focusSession && focusSession.stop.code!==data.stop){
    const closed=new Promise(resolve=>el("focusView").addEventListener("close",resolve,{once:true}));
    el("focusView").close();
    await closed;
  }
  if(!focusSession)openFocus(stop,data.service);
  if(focusSession?.stop.code===data.stop){
    selectFocusService(focusSession,data.service);
    el("focusWalk").value=String(data.walk);
    el("focusMargin").value=String(data.margin);
    el("focusMargin").onchange();
    if(manage){
      el("alarmRepeat").value=data.clock?"weekday":"once";
      if(data.clock)el("alarmTime").value=data.clock;
      el("focusAlerts").open=true;
      display();
    }
  }
}
el("manageAlarm").onclick=()=>openAlert(active,true);
navigator.serviceWorker?.addEventListener("message",e=>{
  if(e.data?.type==="open-focus")openAlert(e.data.data);
});
const incoming=Object.fromEntries(new URLSearchParams(location.search));
if(/^\d{5}$/.test(incoming.stop) && /^[a-z0-9]{1,8}$/i.test(incoming.service) &&
  /^(0|[1-9]|[12]\d|30)$/.test(incoming.walk) && /^[135]$/.test(incoming.margin)){
  history.replaceState(null,"",location.pathname);
  openAlert(incoming);
}
setup();

// Background ride alerts have their own job. They never overwrite a departure.
import {rideStops,validStops} from "./journey.mjs";
const rideKey="cango.ride.pending";
const rideText=roadWords;
let pendingRide, owner, updating=false, syncing=false;
const explain=text=>{el("rideStatus").textContent=text;};
const stopButton=()=>rideText("Cancel trip alerts","取消行程提醒","Batalkan peringatan","பயண அறிவிப்பை ரத்து செய்");
function paintRide(){
  const show=!!pendingRide?.active;
  const btn=el("ridePush");
  el("rideManage").hidden=!show;
  el("rideCancel").disabled=updating;
  el("rideCancel").textContent=stopButton();
  const stop=pendingRide?.stops?.[0];
  const summary=stop?rideText("Next trip reminder for ","下个行程提醒：","Peringatan seterusnya untuk ","அடுத்த நினைவூட்டல் ")+stop.stop+" · ~"+sgTime(stop.at):
    rideText("Check trip alerts","查看行程提醒","Semak peringatan","அறிவிப்புகளைச் சரிபார்");
  el("rideSummary").textContent=summary;
  btn.hidden=true;
  if(!ride.it)return;
  btn.disabled=updating;
  if(show){
    btn.hidden=false;
    btn.textContent=stopButton();
    explain(summary);
    return;
  }
  if(!config?.journeys || !config.publicKey || config.scheduled===false){
    explain(rideText("Keep Ride mode visible. Background alerts are unavailable.","请保持乘车模式可见，后台提醒暂不可用。","Kekalkan mod perjalanan pada skrin. Peringatan latar tidak tersedia.","பயண முறையைத் திறந்து வைக்கவும். பின்னணி அறிவிப்பு கிடைக்கவில்லை."));
    return;
  }
  if(!backgroundReady()){explain(deviceHint());return;}
  const stops=rideStops(ride.it,ride.i,Date.now());
  if(!validStops(stops,Date.now())){
    explain(rideText("No eligible upcoming stops within four hours.","四小时内无可设置提醒的车站。","Tiada hentian sesuai dalam empat jam.","நான்கு மணி நேரத்தில் பொருத்தமான நிறுத்தம் இல்லை."));
    return;
  }
  btn.textContent=rideText("Enable trip alerts","开启行程提醒","Aktifkan peringatan","பயண அறிவிப்பை இயக்கு");
  btn.hidden=false;
  explain(rideText("About 2 min before transfers and your last stop. Uses estimated times, not GPS. Stops and times are shared with CanGo and may appear on your lock screen.",
    "换乘和下车前约两分钟提醒。按预计时间，不使用定位。车站和时间会发送至 CanGo，可能显示在锁屏上。",
    "Kira-kira 2 minit sebelum pertukaran dan hentian akhir. Berdasarkan anggaran masa tanpa GPS. Hentian dan masa dikongsi dengan CanGo dan boleh muncul pada skrin kunci.",
    "மாறுவதற்கும் இறங்குவதற்கும் சுமார் 2 நிமிடம் முன் அறிவிப்பு. GPS இல்லாத நேரக் கணிப்பு. நிறுத்தமும் நேரமும் CanGo உடன் பகிரப்பட்டு பூட்டுத் திரையில் தெரியலாம்."));
}
function rememberRide(job){
  pendingRide=job;
  if(!job.active)owner=null;
  try{
    if(job.active)localStorage.setItem(rideKey,JSON.stringify({active:true,ref:job.ref,end:job.end}));
    else localStorage.removeItem(rideKey);
  }catch{}
  paintRide();
}
function unconfirmed(){
  const warning=rideText("Couldn’t confirm trip alerts. Check your connection and retry.","无法确认行程提醒，请检查网络并重试。","Semak sambungan dan cuba lagi.","இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.");
  explain(warning);
  if(pendingRide?.active)el("rideSummary").textContent=warning;
}
async function syncRide(){
  if(!pendingRide?.active || updating || syncing)return;
  if(pendingRide.end<=Date.now())return rememberRide({active:false});
  const prior=pendingRide;
  syncing=true;
  try{
    const job=await request("journeyStatus");
    if(!updating && prior===pendingRide){
      if(job.ref!==prior.ref)owner=null;
      rememberRide(job);
    }
  }catch{unconfirmed();}
  finally{syncing=false;}
}
async function updateRide(action){
  if(updating)return;
  const trip=ride.it;
  const ref=pendingRide?.ref;
  updating=true;
  paintRide();
  try{
    if(action==="journey"){
      const subscription=await subscribe(explain);
      if(ride.it!==trip || !trip)return;
      const stops=rideStops(trip,ride.i,Date.now());
      if(!validStops(stops,Date.now())){paintRide();return;}
      const job=await request(action,{subscription:subscription.toJSON(),stops,lang:el("locale").value});
      owner=trip;
      rememberRide(job);
    }else{
      const job=await request(action,{ref,index:ride.i});
      if(job.ref!==ref)owner=null;
      rememberRide(job);
    }
  }catch{
    updating=false;
    paintRide();
    unconfirmed();
    return;
  }finally{
    updating=false;
    el("ridePush").disabled=el("rideCancel").disabled=false;
  }
  if(owner && owner!==ride.it)return updateRide("journeyCancel");
  if(owner && pendingRide.stops?.[0]?.i<ride.i)return updateRide("journeyAdvance");
}
el("ridePush").onclick=()=>updateRide(pendingRide?.active?"journeyCancel":"journey");
el("rideCancel").onclick=()=>updateRide("journeyCancel");
document.addEventListener("journey-start",async()=>{
  paintRide();
  await checkConfig();
  paintRide();
  await syncRide();
});
document.addEventListener("journey-end",()=>{if(owner===ride.it)updateRide("journeyCancel");});
document.addEventListener("journey-advance",()=>{
  if(owner===ride.it && pendingRide?.stops?.[0]?.i<ride.i)updateRide("journeyAdvance");
  else paintRide();
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncRide();});
document.addEventListener("language-change",paintRide);
setInterval(()=>{if(!document.hidden && pendingRide?.active && (pendingRide.stops?.[0]?.at||pendingRide.end)<=Date.now())syncRide();},30000);
function returnToRide(){
  syncRide();
  if(!ride.it)toast(rideText("Check your stop against the signs. Reminders use estimated times.","请确认站名，提醒时间仅供参考。","Semak hentian. Masa ialah anggaran.","நிறுத்தத்தைச் சரிபார்க்கவும். நேரம் மதிப்பீடு மட்டுமே."));
}
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==="ride-notice")returnToRide();});
try{pendingRide=JSON.parse(localStorage.getItem(rideKey));}catch{}
paintRide();
syncRide();
if(incoming.rideNotice==="1"){
  history.replaceState(null,"",location.pathname);
  returnToRide();
}
