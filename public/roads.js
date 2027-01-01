// EMAS coordinates identify signboards, not the hazards they describe.
const roadWords = (en,zh,ms,ta) => ({"zh-Hans":zh,ms,ta})[$("locale").value] || en;
(() => {
  const panel=$("roads"), field=$("roadQuery"), list=$("roadItems"), lead=panel.querySelector("summary");
  const {severity}=commuteMath, t=roadWords;
  let rows=[], shownFeed, position=0, paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const linkTo=i=>"https://www.google.com/maps/search/?api=1&query="+i.lat+","+i.lng;
  const sign=i=>i.type==="EMAS";
  const mapLabel=i=>sign(i)?t("Sign location ↗","路牌位置 ↗","Lokasi papan ↗","பலகை இடம் ↗"):translateUI("View on map ↗");
  const title=i=>translateUI(i.type);
  function render(){
    const q=field.value.trim().toLowerCase();
    const items=rows.filter(i=>[i.type,title(i),i.message].join(" ").toLowerCase().includes(q));
    const top=list.scrollTop;
    list.replaceChildren();
    if(!items.length && q)list.textContent=translateUI("No matching reports");
    for(const item of items){
      const row=document.createElement("article");
      row.dataset.level=severity(item);
      if(rows[position]===item)row.className="current";
      const heading=document.createElement("b"),body=document.createElement("div");
      heading.textContent=title(item)+(item.time?" · "+item.time:"");
      body.lang="en";
      body.textContent=item.message;
      const link=document.createElement("a");
      link.href=linkTo(item);
      link.target="_blank";
      link.rel="noopener noreferrer";
      link.textContent=mapLabel(item);
      row.append(heading,body,link);
      list.append(row);
    }
    list.scrollTop=top;
  }
  function leadText(item){
    const slow=/^heavy traffic(?: on |,)/i, place=item.message.replace(slow,"").replace(/,(?=\S)/g,", ");
    if(slow.test(item.message))return t("Slow","缓慢","Perlahan","நெரிசல்")+": "+place;
    return sign(item)?place:title(item)+" · "+place.replace(/^(?:accident|road works|vehicle breakdown|obstacle|road closure) on /i,"");
  }
  function paint(){
    const item=rows[position], level=item?severity(item):0;
    panel.dataset.level=level;
    panel.querySelector(".roadIcon").textContent=["i","!","⚠"][level];
    $("roadSeverity").textContent=!item?"":[t("Advisory","提示","Makluman","தகவல்"),t("Caution","注意","Awas","கவனம்"),t("High impact","严重","Kesan tinggi","அதிக பாதிப்பு")][level];
    $("roadLead").textContent=item?leadText(item):
      translateUI(!navigator.onLine||traffic.unavailable||traffic.incidentDown?"Traffic updates unavailable":"No incidents reported");
    $("roadPager").hidden=!item;
    if(!item)return;
    $("roadMap").href=linkTo(item);
    $("roadMap").textContent=mapLabel(item);
    $("roadCount").textContent=(position+1)+" / "+rows.length;
    for(const id of ["roadBack","roadNext","roadPlay"])$(id).hidden=rows.length<2;
    $("roadPlay").textContent=paused?"▶":"Ⅱ";
    $("roadPlay").setAttribute("aria-label",paused?t("Resume rotation","继续轮播","Sambung putaran","தொடர்க"):t("Pause rotation","暂停轮播","Jeda putaran","இடைநிறுத்து"));
  }
  function active(){return !document.hidden && !$("bulletin").hidden && !document.querySelector("dialog[open],.sheet:not([hidden])");}
  function tick(){
    if(shownFeed!==traffic || Date.now()-traffic.at>=120000) refresh();
  }
  async function refresh(){
    if(!active()){shownFeed=null;return;}
    $("roadRefresh").disabled=true;
    if(navigator.onLine)await loadTraffic();
    const down=!navigator.onLine || traffic.unavailable;
    const current=rows[position];
    shownFeed=traffic;
    rows=down?[]:[...traffic.list,...(traffic.signs||[])].sort((a,b)=>severity(b)-severity(a));
    position=(paused||panel.open)?Math.max(0,rows.findIndex(r=>r.message===current?.message)):0;
    paint();
    $("roadTime").textContent=down?"LTA DataMall":"LTA · "+sgTime(traffic.reported || traffic.at)+" SGT · "+rows.length+
      (traffic.signsDown||traffic.incidentDown?" · "+t("Partial feed","部分数据","Data separa","பகுதி தகவல்"):"");
    field.hidden=!rows.length;
    if(panel.open)render();
    $("roadRefresh").disabled=false;
  }
  function showCurrent(){const row=list.querySelector(".current");list.scrollTop=row?row.offsetTop-list.offsetTop:0;}
  function step(n,manual=true){
    if(rows.length<2)return;
    if(manual)paused=true;
    position=(position+n+rows.length)%rows.length;
    paint();
    if(panel.open){render();showCurrent();}
  }
  $("roadBack").onclick=()=>step(-1);
  $("roadNext").onclick=()=>step(1);
  $("roadPlay").onclick=()=>{paused=!paused;paint();};
  let start,swiped=0;
  lead.addEventListener("touchstart",e=>{start=e.touches[0];},{passive:true});
  lead.addEventListener("touchend",e=>{
    if(!start)return;
    const end=e.changedTouches[0], dx=end.clientX-start.clientX;
    if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)){
      swiped=Date.now();step(dx<0?1:-1);
    }
    start=null;
  },{passive:true});
  lead.addEventListener("touchcancel",()=>{start=null;});
  lead.onclick=e=>{if(Date.now()-swiped<400)e.preventDefault();};
  field.oninput=()=>{render();list.scrollTop=0;};
  panel.ontoggle=async()=>{if(panel.open){await refresh();showCurrent();}};
  $("roadRefresh").onclick=()=>{traffic.at=0;refresh();};
  window.addEventListener("online",()=>{traffic.at=0;refresh();});
  window.addEventListener("offline",refresh);
  window.addEventListener("pageshow",tick);
  document.addEventListener("visibilitychange",tick);
  document.addEventListener("close",tick,true);
  for(const node of [$("bulletin"),...document.querySelectorAll(".sheet")])
    new MutationObserver(tick).observe(node,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("language-change",refresh);
  setInterval(tick,5000);
  setInterval(()=>{if(!paused && !panel.open && active() && !$("roadMap").matches(":focus,:hover") && !start)step(1,false);},8000);
  refresh();
})();