// The Singapore calendar changes at midnight SGT, even for a travelling rider.
function seasonalTheme(now) {
  const day = new Date(now + 8 * 3600000).toISOString().slice(0,10);
  const md = day.slice(5);
  if (md >= "12-30" || md <= "01-10") return "newyear";
  if (md >= "12-01") return "christmas";
  if (md >= "08-05" && md <= "08-10") return "national";
  // Moveable festival windows around MOM's published Singapore holidays.
  // https://www.mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027
  const windows = [
    ["2027-02-03","2027-02-12","lunar"],
    ["2027-03-07","2027-03-13","raya"],
    ["2027-10-25","2027-10-31","deepavali"]
  ];
  return windows.find(([a,b]) => day >= a && day <= b)?.[2] || "off";
}

// Weekday rush hours only. 2027 holidays: https://data.gov.sg/datasets/d_0ba69fc6d56717ff0bf8083c6af3bb84/view
// shortcut: 2027 dates only, add 2028's when MOM publishes them (usually mid-year).
const HOLIDAYS_2027 = ["01-01","02-06","02-07","02-08","03-10","03-26","05-01","05-17","05-20","08-09","10-28","12-25"].map(d=>"2027-"+d);
function isPeak(now) {
  const sg = new Date(now + 8 * 3600000), h = sg.getUTCHours(), day = sg.getUTCDay();
  return day > 0 && day < 6 && !HOLIDAYS_2027.includes(sg.toISOString().slice(0,10)) && ((h >= 7 && h < 9) || (h >= 17 && h < 20));
}

(() => {
  const picker=document.getElementById("festival");
  const hero=document.querySelector(".hero");
  const key="cango.festive";
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  const star=(x,y,size=1)=>`<g transform="translate(${x} ${y}) scale(${size})"><path class="shimmer" fill="#fff2af" d="M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6"/></g>`;
  const shimmer=star(37,18,.75)+star(82,9,.55)+star(121,14,.8);
  const lights=colors=>`<path d="M102 31q16 19 33 0q16 19 32 0" fill="none" stroke="#ffe4ad" stroke-width=".9"/>`+
    repeat(9,i=>`<circle class="shimmer" style="animation-delay:-${i*.58}s" cx="${103+i*8}" cy="${32+9.5*(1-((i%4-2)/2)**2)}" r="2.25" fill="${colors[i%colors.length]}"/>`);
  const christmas=`<rect x="188" y="54" width="6" height="15" fill="#75442d"/>
    <path d="M191 14l-13 22h6l-11 13h7l-12 13q23 5 46 0l-12-13h7l-11-13h6z" fill="#044e47"/>
    <path d="M191 14l-13 22q13 3 26 0zM184 37l-11 12q17 4 36 0l-11-12q-7 6-14 0" fill="#229f75"/>
    <path d="M181 32q10 5 19-1m-23 15q13 3 26-3m-29 16q18 4 34-4" fill="none" stroke="#ffdc7e" stroke-width="1.6"/>
    <path class="shimmer" fill="#ffe280" d="M191 6l2.3 5 5.7.7-4.3 4 1.1 5.6-4.8-2.8-5 2.8 1.2-5.6-4.3-4 5.8-.7z"/>
    <g fill="#ff6861"><circle cx="188" cy="32" r="2.4"/><circle cx="198" cy="45" r="2.6"/><circle cx="182" cy="57" r="2.6"/></g>`+
    lights(["#ff8774","#fff4a6","#93ffdd"])+shimmer+
    repeat(17,i=>`<circle class="drift" fill="white" cx="${14+i*12}" cy="${(i*29)%66+3}" r="${1+i%3*.35}" style="animation-duration:${6+i%5}s;animation-delay:-${i*1.7}s"/>`);
  function fireworks(national){
    const colors=national?["#ff7775","#fff","#ff7775"]:["#ffcf67","#86fff1","#ffa6ce"];
    return colors.map((color,i)=>`<g transform="translate(${[40,111,189][i]} ${[24,19,26][i]})">
      <g class="sparkBurst" style="animation-delay:-${i*1.65}s" stroke="${color}" stroke-width="2.4" stroke-linecap="round">
      ${repeat(12,n=>`<path transform="rotate(${30*n})" d="M0 7v${n%2?5:10}"/>`)}</g></g>`).join("")+lights(colors);
  }
  // 2027 in marquee bulbs. The Singapore Flyer stands in for the zero.
  const two="c0-17 25-17 25-1c0 13-25 17-25 33h26", seven="h26l-15 43";
  const digit=(x,y,d,i)=>`<g transform="translate(${x} ${y})" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 0${d}" stroke="#ff9d3c" stroke-opacity=".28" stroke-width="15"/><path d="M0 0${d}" stroke="#b4481f" stroke-width="10"/>
    <path d="M0 0${d}" stroke="#ffc34d" stroke-width="7.4"/><path class="bulbs" style="animation-delay:-${i*.4}s" d="M0 0${d}" stroke="#fffbe6" stroke-width="3" stroke-dasharray="0 6.2"/></g>`;
  const wheel=`<path d="M147 96l13-25 13 25" fill="none" stroke="#7fb9c9" stroke-width="2.6"/><g class="flyer">
    <circle cx="160" cy="71" r="20.5" fill="#0b1c43" fill-opacity=".55" stroke="#ff9d3c" stroke-opacity=".28" stroke-width="13"/><circle cx="160" cy="71" r="20.5" fill="none" stroke="#b4481f" stroke-width="7.5"/><circle cx="160" cy="71" r="20.5" fill="none" stroke="#ffc34d" stroke-width="5"/>
    ${repeat(8,i=>`<path transform="rotate(${i*45} 160 71)" d="M160 71V53" stroke="#ffe6a6" stroke-width="1"/>`)}
    ${repeat(12,i=>`<circle transform="rotate(${i*30} 160 71)" cx="160" cy="50.5" r="2.5" fill="${["#fffbe6","#ff8fb3","#86fff1"][i%3]}"/>`)}</g><circle cx="160" cy="71" r="3" fill="#fffbe6"/>`;
  const burst=(x,y,size,color,delay)=>`<g transform="translate(${x} ${y}) scale(${size})"><g class="sparkBurst" style="animation-delay:-${delay}s" stroke="${color}" stroke-width="2" stroke-linecap="round" fill="${color}">
    ${repeat(16,n=>`<path transform="rotate(${22.5*n})" d="M0-${n%2?7:9}V-${n%2?13:19}"/>${n%2?"":`<circle transform="rotate(${22.5*n})" cy="-23" r="1.1" stroke="none"/>`}`)}</g></g>`;
  const newyear=`<defs><linearGradient id="nyFade"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff"/></linearGradient><mask id="nyMask"><rect width="280" height="130" fill="url(#nyFade)"/></mask></defs>
    ${repeat(20,i=>`<circle class="shimmer" style="animation-delay:-${i*.7}s" cx="${(i*67)%190+2}" cy="${(i*23)%52+2}" r="${.6+i%3*.3}" fill="#fff"/>`)}
    ${burst(184,38,.75,"#ff8fb3",0)}${burst(224,46,.55,"#86fff1",1.1)}${burst(130,34,.8,"#ffcf67",2.1)}${burst(88,46,.6,"#86fff1",3.9)}${burst(160,30,.55,"#ff9a7a",3)}
    <g mask="url(#nyMask)"><path fill="#3f7fa0" opacity=".42" d="M20 112V86h15V74h12v12h10V64h13v22h12V72h9v-8h9v34h14V60h14v20h12V54h10v26h14V62h16v20h12V50h11v32h13V66h14v18h10v28z"/>
    <path fill="#0a2a4d" d="M70 112l6-30h7l-2 30zm16 0l6-30h7l-2 30zm16 0l6-30h7l-2 30zM70 76l49-2-6 8H77z"/>
    <path d="M0 110h280v20H0z" fill="#07142f" opacity=".75"/><path d="M0 110h280" stroke="#8fe0dc" stroke-width="2.4"/><path stroke="#07142f" stroke-width="5" d="M60 111v8m60-8v8m60-8v8m60-8v8"/></g>
    ${digit(104,66,two,0)}${wheel}${digit(196,66,two,1)}${digit(236,55,seven,2)}
    <g class="reflect" stroke-linecap="round" stroke-width="1.8" opacity=".75">${repeat(13,i=>`<path d="M${100+i*13} ${119+i%3*3.4}h${5+i%4*2}" stroke="${["#ffc34d","#ff8fb3","#86fff1"][i%3]}"/>`)}</g>
    <g class="train"><rect x="3" y="99" width="66" height="10.5" rx="5" fill="#fff"/><path d="M8 103.6h55" stroke="#164e62" stroke-width="4" stroke-dasharray="7 3"/><path d="M5 107.6h62" stroke="#fd8163" stroke-width="1.8"/></g>`;
  function lantern(x,y,size){
    return `<g transform="translate(${x} 0) scale(${size})"><g class="sway" style="animation-delay:-${x%5}s">
      <path d="M0 0v${y}" stroke="#ffcf71" stroke-width="1.6"/>
      <g transform="translate(0 ${y})">
        <rect x="-6" y="-2" width="12" height="24" rx="2" fill="#ffc153"/>
        <rect x="-12" width="24" height="20" rx="9" fill="#f44438"/>
        <ellipse cy="10" rx="6" ry="10" stroke="#ffa545" fill="#ff6843"/>
        <path d="M0 22v8" stroke="#ffce61" stroke-width="3"/>
        ${star(0,10,.8)}</g></g></g>`;
  }
  const raya=`<path fill="#ffe59e" d="M199 7a20 20 0 1 0 10 32A20 20 0 0 1 199 7"/>`+
    star(205,22,1.2)+[36,62].map((x,i)=>`<g transform="translate(${x} 0)"><g class="sway" style="animation-delay:-${i*2}s">
    <path d="M0 0v${i?8:19}" stroke="#fff0ab"/><g transform="translate(0 ${i?18:29})"><path d="M0 8l-3 10m4-10 4 8" stroke="#b6ec73" stroke-width="3"/>
    <g transform="rotate(45)"><rect x="-8" y="-8" width="16" height="16" fill="#ffdc6b"/><path fill="#1ba760" d="M-8-8h8v8h-8zM0 0h8v8H0z"/></g></g></g></g>`).join("")+lights(["#fef8ba","#6dffad"]);
  const lamps=[26,135,190].map((x,i)=>`<g transform="translate(${x} 52) scale(${i===2?1.3:.95})">
    <circle class="shimmer" cy="-9" r="15" fill="#ffbd472e"/>
    <path d="M-14 0Q0 22 14 0Z" fill="#f26742" stroke="#ffb34c" stroke-width="1.5"/>
    <path class="flame" d="M0 0Q-9-3 1-17Q0-11 4-8Q8-3 0 0" fill="#ffda68"/><path d="M0 0Q-4-2 0-8Q5-2 0 0" fill="#fffee0"/></g>`).join("")+shimmer;
  const art={christmas,national:fireworks(true),lunar:lantern(35,14,1)+lantern(64,7,.78)+lantern(191,18,1.12)+lights(["#ff6861","#fff39b"]),raya,deepavali:lamps,newyear:fireworks(false),off:""};
  try{
    const saved=localStorage.getItem(key);
    if([...picker.options].some(opt=>opt.value===saved))picker.value=saved;
  }catch{}
  function update(){
    const theme=picker.value==="auto"?seasonalTheme(Date.now()):picker.value;
    if(hero.dataset.season===theme)return;
    hero.dataset.season=theme;
    document.getElementById("celebration").innerHTML=art[theme]||"";
    // The sign says 2027, so later New Years fall back to the plain fireworks until it is redrawn.
    const sign=theme==="newyear"&&Date.now()<Date.parse("2027-12-01T00:00:00+08:00");
    hero.classList.toggle("sign",sign);
    document.getElementById("nyScene").innerHTML=sign?newyear:"";
  }
  picker.onchange=()=>{
    try{localStorage.setItem(key,picker.value);}catch{}
    update();
  };
  // Tap the banner for a firework. Buttons, the language menu and reduced motion are left alone.
  const calm=matchMedia("(prefers-reduced-motion: reduce)");
  hero.addEventListener("click",e=>{
    if(!["newyear","national"].includes(hero.dataset.season)||calm.matches||e.target.closest("button,select,label,a"))return;
    const box=hero.getBoundingClientRect(), color=["#ffcf67","#ff8fb3","#86fff1"][Math.floor(Math.random()*3)];
    if(hero.querySelectorAll(".tapBurst").length>7)return;
    hero.insertAdjacentHTML("beforeend",`<svg class="tapBurst" aria-hidden="true" viewBox="-30 -30 60 60" style="left:${e.clientX-box.left}px;top:${e.clientY-box.top}px"><g stroke="${color}" fill="${color}" stroke-width="1.7" stroke-linecap="round">${repeat(18,n=>`<path transform="rotate(${20*n})" d="M0-${n%2?10:13}V-${n%2?16:22}"/><circle transform="rotate(${20*n+10})" cy="-${n%2?19:26}" r="1" stroke="none"/>`)}</g></svg>`);
    const spark=hero.lastElementChild;spark.addEventListener("animationend",()=>spark.remove());
  });
  update();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)update();});
  window.addEventListener("pageshow",update);
  function midnight(){
    const day=86400000;
    setTimeout(()=>{update();midnight();},day-(Date.now()+28800000)%day+1000);
  }
  midnight();
})();