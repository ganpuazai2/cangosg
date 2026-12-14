// Local geometry in metres near Singapore. Sample the bus line, not just vertices.
const commuteMath = (() => {
  function severity(i) {
    const s=i.type+" "+i.message;
    return /accident|heavy traffic|closure|closed|jam\b|collision|fire\b|road block|congestion/i.test(s)?2:
      /breakdown|obstacle|diversion|flood|slow|blocked|avoid|delay/i.test(s)?1:0;
  }
  const xy=([a,b])=>[(a-1)*110600,(b-103)*111200];
  const distance=(x,y,a,b,u,v)=>{
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
    return Math.hypot(x-a-t*u,y-b-t*v);
  };
  const key=(x,y)=>Math.floor(x/100)*10000+Math.floor(y/100);
  function index(links) {
    const grid=new Map();
    for(const [a,b,c,d,band] of links){
      const [x,y]=xy([a,b]), [z,w]=xy([c,d]), u=z-x,v=w-y,len=Math.hypot(u,v);
      if(len<4 || len>1000 || ![1,2].includes(band))continue;
      const line={x,y,u,v,len,band};
      for(let i=Math.floor((Math.min(x,z)-20)/100);i<=Math.floor((Math.max(x,z)+20)/100);i++)
        for(let j=Math.floor((Math.min(y,w)-20)/100);j<=Math.floor((Math.max(y,w)+20)/100);j++){
          const k=i*10000+j;
          if(!grid.has(k))grid.set(k,[]);
          grid.get(k).push(line);
        }
    }
    return grid;
  }
  function analyze(legs,incidents,grid,decode){
    const hits=new Map(),slow=[], events=incidents.map(i=>[i,...xy([i.lat,i.lng])]);
    let extra=0,missing=false;
    for(const leg of legs){
      if(leg.mode!=="BUS")continue;
      const line=leg.points?decode(leg.points).map(xy):[];
      if(line.length<2){missing=true;continue;}
      // Compare to the scheduled average, capped at 30 km/h. Use the upper
      // end of each observed band. Never add this to the live arrival time.
      const normal=leg.minutes>0?Math.min(30,leg.metres*.06/leg.minutes):0;
      let run=0,delta=0,total=0;
      const finish=()=>{if(run>=200){total+=run;extra+=delta;} run=delta=0;};
      for(let i=1;i<line.length;i++){
        const [a,b]=line[i-1], u=line[i][0]-a,v=line[i][1]-b,len=Math.hypot(u,v);
        if(!len)continue;
        if(len>1500){finish();missing=true;continue;}
        for(const [incident,x,y] of events){
          if(distance(x,y,a,b,u,v)<=80 && !hits.has(incident))hits.set(incident,leg.route);
        }
        if(!grid){finish();continue;}
        const n=Math.ceil(len/20);
        for(let j=0;j<n;j++){
          const x=a+u*(j+.5)/n,y=b+v*(j+.5)/n;
          let nearest=20,speed=0;
          for(const l of grid.get(key(x,y))||[]){
            if((u*l.u+v*l.v)<.87*len*l.len)continue;
            const d=distance(x,y,l.x,l.y,l.u,l.v);
            if(d<nearest){nearest=d;speed=l.band===1?9:19;}
          }
          if(!speed){finish();continue;}
          run+=len/n;
          if(normal>speed)delta+=len/n*.06*(1/speed-1/normal);
        }
      }
      finish();
      if(total)slow.push({route:leg.route,metres:Math.round(total/100)*100});
    }
    const near=[...hits].map(([incident,route])=>({incident,route})).sort((a,b)=>severity(b.incident)-severity(a.incident));
    return {near,slow,missing,minutes:extra>=1?Math.round(extra):0,warning:!!(near.length||slow.length)};
  }
  function usual(records,now){
    const sg=t=>new Date(t+28800000);
    const minute=d=>d.getUTCHours()*60+d.getUTCMinutes();
    const weekend=d=>[0,6].includes(d.getUTCDay());
    const current=sg(now),groups=new Map();
    for(const event of records){
      const date=sg(event.t);
      if(now-event.t>30*86400000 || now<=event.t || weekend(date)!==weekend(current))continue;
      const ahead=minute(date)-minute(current);
      if(ahead< -10 || ahead>60)continue;
      const k=JSON.stringify([event.from?.name,event.to.name,event.only]);
      if(!groups.has(k))groups.set(k,{event,days:new Set()});
      groups.get(k).days.add(date.toISOString().slice(0,10));
    }
    return [...groups.values()].filter(g=>g.days.size>=2).sort((a,b)=>b.days.size-a.days.size)[0]?.event;
  }
  return {severity,index,analyze,usual};
})();