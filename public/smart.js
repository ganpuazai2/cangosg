const smartCommute=(()=>{
  const t=roadWords, opt=$("learnCommutes"), storage="cango.usual.v1";
  let speed, fetching, currentHome, revision=0;
  const hasBus=it=>it.legs.some(l=>l.mode==="BUS");
  const hasRail=it=>it.legs.some(l=>l.mode==="SUBWAY"||l.mode==="TRAM");
  const fresh=(time,ttl)=>time && Date.now()-time<ttl && time-Date.now()<60000;
  async function speeds(){
    if(fresh(speed?.at,300000))return;
    fetching ||= api("/api/traffic?view=speeds").then(d=>{
      if(!Array.isArray(d.slow)||!fresh(d.asOf,450000))throw Error();
      speed={grid:commuteMath.index(d.slow),at:d.asOf,complete:d.complete};
    }).catch(()=>{speed={at:Date.now()};}).finally(()=>{fetching=null;});
    await fetching;
  }
  function inspect(it){
    const incidents=navigator.onLine && !traffic.unavailable && !traffic.incidentDown &&
      fresh(traffic.reported||traffic.at,300000);
    const grid=navigator.onLine && fresh(speed?.at,450000)?speed.grid:null;
    const result=commuteMath.analyze(it.legs,incidents?traffic.list:[],grid,decodePolyline);
    result.roadKnown=incidents && !result.missing;
    result.speedKnown=!!grid;
    result.railUnknown=hasRail(it) && (!navigator.onLine || !fresh(state.railChecked,360000) || state.railDisrupted);
    return result;
  }
  function add(parent,tag,text){
    const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  function action(parent,text,run){
    const button=add(parent,"button",text);button.className="chip";
    button.onclick=e=>{e.stopPropagation();run();};
  }
  const bus=n=>translateUI("Bus")+" "+n;
  function describe(box,result,full=true){
    box.replaceChildren();
    const {near,slow,minutes,warning,roadKnown,speedKnown}=result;
    box.dataset.risk=String(warning);
    if(near.length){
      const {route,incident}=near[0];
      add(box,"b",bus(route)+" · "+t("Nearby report","附近路况","Laporan berdekatan","அருகிலுள்ள தகவல்"));
      add(box,"div",incident.message).lang="en";
      for(const h of near.slice(1,3)) add(box,"small",bus(h.route)+" · "+h.incident.message);
    }
    for(const seg of slow){
      add(box,"div",bus(seg.route)+" · "+t("Slow traffic","车流缓慢","Trafik perlahan","மெதுவான போக்குவரத்து")+" · "+seg.metres+" m");
    }
    if(minutes){
      add(box,"div",t("If speeds persist, allow about "+minutes+" extra min. Consider an earlier bus.",
        "若车速持续偏低，建议多留约 "+minutes+" 分钟，搭乘较早班次。",
        "Jika trafik kekal perlahan, tambah kira-kira "+minutes+" minit. Cuba bas lebih awal.",
        "இதே வேகம் நீடித்தால் சுமார் "+minutes+" நிமிடம் கூடுதலாக ஒதுக்கி முந்தைய பேருந்தை முயலவும்."));
      add(box,"small",t("Experimental estimate from road speeds. Bus times unchanged.",
        "道路车速试算，不调整巴士到站时间。","Anggaran percubaan berdasarkan kelajuan jalan. Waktu bas kekal.",
        "சாலை வேக மதிப்பீடு மட்டுமே. பஸ் நேரம் மாறவில்லை."));
    }else if(warning){
      add(box,"small",t("Allow extra time. Your bus may be unaffected.","请预留时间，巴士未必受影响。","Sediakan masa tambahan. Bas anda mungkin tidak terjejas.","கூடுதல் நேரம் ஒதுக்கவும். பஸ் பாதிக்கப்படாமல் இருக்கலாம்."));
    }
    if(!warning && roadKnown && full)add(box,"b",t("No nearby incident reports","附近暂无事故报告","Tiada laporan berdekatan","அருகில் சம்பவப் பதிவுகள் இல்லை"));
    if(!roadKnown)add(box,"small",t("Incident check unavailable","无法查询附近事故","Semakan insiden tidak tersedia","சம்பவ நிலை கிடைக்கவில்லை"));
    if(full || warning)add(box,"small",fetching && !speedKnown?t("Checking road speeds…","正在查询车速…","Menyemak kelajuan…","சாலை வேகம் சரிபார்க்கப்படுகிறது…"):!speedKnown?t("Road speeds unavailable","暂无车速数据","Kelajuan tidak tersedia","சாலை வேகம் கிடைக்கவில்லை"):
      (speed.complete?t("Road speeds","道路车速","Kelajuan jalan","சாலை வேகம்"):t("Partial speed coverage","仅部分路段有车速数据","Data kelajuan separa","சில சாலைகளின் வேகம் மட்டும்"))+" · "+sgTime(speed.at));
  }
  // Check one complementary mode only after a report matches. Reuse on reselection.
  const comparisons=new WeakMap();
  async function compareMode(box,mode){
    const plan=state.lastRoutes;
    if(!plan?.origin || !plan.destination || !navigator.onLine)return;
    let item=comparisons.get(plan);
    if(!item || !fresh(item.at,180000)){
      item={at:Date.now(),mode,request:fetchRoutes(plan.origin,plan.destination,"now",null,mode).catch(()=>null)};
      comparisons.set(plan,item);
    }
    if(item.mode!==mode)return;
    const data=await item.request;
    if(!box.isConnected || !data || data._stale || state.lastRoutes!==plan)return;
    const alt=data.its.find(it=>{
      if(it.affected || !(mode==="mrt"?hasRail(it):hasBus(it)))return false;
      const status=inspect(it);
      return !status.warning && !status.railUnknown && (!hasBus(it)||status.roadKnown);
    });
    if(!alt)return;
    const button=box.querySelector("button");
    if(!button)return;
    const label=alt.legs.filter(l=>l.mode!=="WALK").map(l=>l.mode==="BUS"?bus(l.route):l.route).join(" → ");
    box.querySelector("b").textContent=t("Consider this other route","也可考虑这条路线","Pertimbangkan laluan ini","இந்த மாற்று வழியையும் பாருங்கள்");
    button.textContent=translateUI(mode==="mrt"?"MRT only":"Bus only")+" · "+label+" · "+translateUI(alt.minutes+" min")+" →";
    button.onclick=e=>{
      e.stopPropagation();
      if(!fresh(item.at,180000)){setOnly(mode);return;}
      state.lastRoutes=null;
      setOnly(mode);
      const ordered=[alt,...data.its.filter(it=>it!==alt)];
      state.lastRoutes={...plan,its:ordered,fallback:data.fallback};
      offerJourney(plan.origin,plan.destination);
      renderRoutes();
      $("routes").scrollIntoView({block:"nearest"});
    };
  }
  function alternatives(cards,its,results){
    const selected=cards.findIndex(c=>c.classList.contains("selected"));
    const problem=i=>results[i].warning || its[i].affected;
    $("routes").querySelector(".smartCompare")?.remove();
    if(selected<0 || !problem(selected))return;
    const box=document.createElement("div");box.className="smartCompare";
    const other=its.findIndex((it,i)=>i!==selected && !problem(i) && !results[i].railUnknown &&
      (!hasBus(it)||results[i].roadKnown) && (hasBus(it)||hasRail(it)));
    if(other!==-1){
      const alt=its[other];
      const label=alt.legs.filter(l=>l.mode!=="WALK").map(l=>l.mode==="BUS"?bus(l.route):l.route).join(" → ");
      add(box,"b",t("Alternative with no matching reports","未发现相关事故的备选路线","Pilihan tanpa laporan sepadan","சம்பவப் பதிவு இல்லாத மாற்று வழி"));
      action(box,label+" · "+translateUI(alt.minutes+" min")+" →",()=>{
        cards[other].click();cards[other].scrollIntoView({block:"nearest"});
      });
    }else{
      add(box,"b",t("Check another route","查看其他路线","Semak laluan lain","மாற்று வழியைப் பார்க்கவும்"));
    }
    if(hasBus(its[selected]) && state.only!=="mrt")
      action(box,t("Check MRT only","查询纯地铁路线","Semak MRT sahaja","MRT மட்டும் தேடு"),()=>setOnly("mrt"));
    if(state.only!=="bus")action(box,t("Check bus only","查询纯巴士路线","Semak bas sahaja","பஸ் மட்டும் தேடு"),()=>setOnly("bus"));
    if(state.only!=="any")action(box,t("Compare bus + MRT","比较巴士和地铁","Banding bas + MRT","பஸ் + MRT ஒப்பிடு"),()=>setOnly("any"));
    cards[selected].querySelector(".jam").append(box);
    if(other===-1)compareMode(box,hasBus(its[selected])?"mrt":"bus");
  }
  async function check(){
    const seq=++revision, plan=state.lastRoutes;
    if(!plan?.its.length || plan.when!=="now" || plan.stale || $("planSheet").hidden)return;
    const cards=[...$("routes").querySelectorAll(".card.route")], its=plan.its;
    if(cards.length!==its.length)return;
    function show(){
      if(seq!==revision || plan!==state.lastRoutes || !cards[0].isConnected || $("planSheet").hidden || document.hidden)return;
      const results=its.map(inspect);
      cards.forEach((card,i)=>{
        const box=card.querySelector(".jam");
        if(hasBus(its[i]))describe(box,results[i]);
        else box.replaceChildren();
      });
      alternatives(cards,its,results);
    }
    if(!navigator.onLine || !its.some(hasBus)){show();return;}
    const slow=speeds();
    await loadTraffic();
    show();
    await slow;show();
  }
  let history=[];
  const recent=data=>data.filter(e=>fresh(e.t,30*86400000)).slice(0,60);
  function save(){
    history=recent(history);
    try{
      if(opt.checked)localStorage.setItem(storage,JSON.stringify(history));
      else localStorage.removeItem(storage);
    }catch{opt.checked=false;history=[];}
  }
  try{
    const records=JSON.parse(localStorage.getItem(storage));
    if(Array.isArray(records)){opt.checked=true;history=recent(records);save();}
  }catch{}
  opt.onchange=()=>{history=[];save();suggest();};
  function record(it,time){
    if(!opt.checked || !state.to || state.when!=="now" || state.lastRoutes?.stale)return;
    const point=p=>({name:p.name,lat:p.lat,lng:p.lng});
    const legs=it.legs.filter(l=>l.mode!=="WALK").map(({mode,route,minutes,metres,points})=>({mode,route,minutes,metres,points}));
    history.unshift({t:time,from:state.from && state.from!==state.here?point(state.from):null,to:point(state.to),only:state.only,legs});
    save();
  }
  function undo(time){
    history=history.filter(e=>e.t!==time);save();
  }
  function open(trip){
    openSheet("planSheet");
    state.lastRoutes=null;
    state.from=trip.from;
    state.to=trip.to;
    $("from").value=trip.from?.name||"";
    $("to").value=trip.to.name;
    $("useHere").classList.toggle("on",!trip.from && !!state.here);
    syncStarTo();updateSaveAs();setWhen("now");setOnly(trip.only);planTrip();
    if(!trip.from && !state.here)$("from").focus();
  }
  async function warn(box,it){
    if(!hasBus(it))return;
    const draw=()=>{
      if(!box.isConnected)return;
      const result=inspect(it);
      box.hidden=!result.warning;
      if(result.warning)describe(box,result,false);
    };
    if(!navigator.onLine){draw();return;}
    const slow=speeds();
    await loadTraffic();draw();
    await slow;draw();
  }
  function home(it,stale){
    const card=$("commuteCard").querySelector(".commute-card");
    currentHome=null;
    if(!card || stale || !hasBus(it))return;
    const box=document.createElement("div");box.hidden=true;box.className="jam";
    card.querySelector(".commute-actions").before(box);
    currentHome={box,it};
    if(homeOpen())warn(box,it);
  }
  const homeOpen=()=>!document.hidden && !$("usualTrip").closest(".view").hidden && !document.querySelector("dialog[open],.sheet:not([hidden])");
  function suggest(){
    if(!homeOpen())return;
    if(currentHome?.box.isConnected)warn(currentHome.box,currentHome.it);
    if(history.length && !fresh(history.at(-1).t,30*86400000))save();
    const box=$("usualTrip"),trip=opt.checked && commuteMath.usual(history,Date.now());
    box.hidden=!trip;
    box.replaceChildren();
    if(!trip)return;
    add(box,"b",t("Usual trip","常用行程","Perjalanan biasa","வழக்கமான பயணம்")+" · "+trip.to.name);
    add(box,"small",t("Based on past trips around","根据以往出行时间","Berdasarkan perjalanan sekitar","முந்தைய பயண நேரம்")+" "+sgTime(trip.t));
    const alert=add(box,"div","");alert.hidden=true;
    warn(alert,trip);
    action(box,t("Check routes now","查看当前路线","Semak laluan sekarang","இப்போது வழிகளைப் பார்க்கவும்"),()=>open(trip));
  }
  function update(){
    if(document.hidden)return;
    if(!$("planSheet").hidden)check();
    else suggest();
  }
  for(const node of [$("planSheet"),$("usualTrip").closest(".view")])
    new MutationObserver(update).observe(node,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",update);
  document.addEventListener("language-change",update);
  window.addEventListener("online",update);
  window.addEventListener("offline",update);
  setInterval(update,120000);
  suggest();
  return {check,record,undo,home};
})();
