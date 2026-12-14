// Share LTA's incident feed with route cards. Keep the original report wording.
(() => {
  const panel = $("roads"), field = $("roadQuery"), list = $("roadItems");
  const priority = item => /heavy traffic|congestion|traffic jam/i.test(item.type+" "+item.message) ? 0 :
    /accident|closure|obstacle/i.test(item.type) ? 1 : /breakdown/i.test(item.type) ? 2 : 3;
  let rows = [], shownFeed;
  function render() {
    const q = field.value.trim().toLowerCase();
    const items = rows.filter(i => [i.type,translateUI(i.type),i.message].join(" ").toLowerCase().includes(q));
    list.replaceChildren();
    if (!items.length && q) list.textContent = "No matching reports";
    for (const item of items) {
      const row = document.createElement("article");
      const heading = document.createElement("b"), body = document.createElement("div");
      heading.textContent = translateUI(item.type) + (item.time ? " · "+item.time : "");
      body.lang = "en";
      body.textContent = item.message;
      row.append(heading,body);
      if (item.lat > 1 && item.lat < 1.6 && item.lng > 103 && item.lng < 105) {
        const link = document.createElement("a");
        link.href = "https://www.google.com/maps/search/?api=1&query="+item.lat+","+item.lng;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = translateUI("View on map ↗");
        row.append(link);
      }
      list.append(row);
    }
  }
  function tick(){
    if(document.querySelector("dialog[open]")) return;
    if(shownFeed !== traffic || Date.now()-traffic.at >= (panel.open?120000:300000)) refresh();
  }
  async function refresh() {
    if (document.hidden || panel.closest(".view").hidden) return;
    $("roadRefresh").disabled = true;
    if (navigator.onLine) await loadTraffic();
    const unavailable = !navigator.onLine || traffic.unavailable;
    shownFeed = traffic;
    rows = unavailable ? [] : [...traffic.list].sort((a,b)=>priority(a)-priority(b));
    const first = rows[0];
    panel.dataset.jam = String(!!first && priority(first) === 0);
    $("roadLead").textContent = unavailable ? "Traffic updates unavailable" : !first ?
      "No incidents reported" : translateUI(first.type)+" · "+first.message.replace(/^(?:heavy traffic|accident|road works|vehicle breakdown|obstacle|road closure) on /i,"");
    $("roadTime").textContent = unavailable ? "LTA DataMall" : "LTA · "+sgTime(traffic.reported || traffic.at)+" SGT · "+rows.length;
    field.hidden = !rows.length;
    if (panel.open) render();
    $("roadRefresh").disabled = false;
  }
  field.oninput = render;
  panel.ontoggle = () => { if (panel.open) refresh(); };
  $("roadRefresh").onclick = () => { traffic.at = 0; refresh(); };
  window.addEventListener("online",()=>{traffic.at=0;refresh();});
  window.addEventListener("offline",refresh);
  document.addEventListener("visibilitychange",tick);
  document.addEventListener("close",tick,true);
  new MutationObserver(tick).observe(panel.closest(".view"),{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("language-change", refresh);
  setInterval(tick,15000);
  refresh();
})();