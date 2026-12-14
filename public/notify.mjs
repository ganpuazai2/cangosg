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
  el("stopQuery").focus();
};
document.addEventListener("click",e=>{
  if(el("stopQuery").dataset.pick && !e.target.closest("#finder,#alarmPick")){
    delete el("stopQuery").dataset.pick;
    el("stopQuery").placeholder="Stop name, road or code";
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
