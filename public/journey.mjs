// Only the upcoming transit legs are shared. No GPS fixes or walking addresses.
const minute=60000;
export function rideStops(it,index,now){
  return it.legs.flatMap((leg,i)=>leg.mode==="WALK" || i<index || !leg.to || !(leg.end>now+minute)?[]:
    [{i,stop:leg.to.slice(0,90),line:String(leg.route||"").slice(0,16),at:leg.end}]);
}
export function validStops(stops,now){
  return Array.isArray(stops) && stops.length>0 && stops.length<=8 &&
    stops.every((s,i)=>s && Number.isInteger(s.i) && s.i>=0 && s.i<32 && (!i||s.i>stops[i-1].i) &&
      Number.isSafeInteger(s.at) && s.at>now+15000 && s.at<=now+4*3600000 &&
      (!i||s.at>stops[i-1].at+minute) && typeof s.stop==="string" && s.stop.trim() && s.stop.length<=90 &&
      typeof s.line==="string" && s.line.length<=16 && !/[\u0000-\u001f]/.test(s.stop+s.line));
}
export function schedule(stops,now){
  return {stops,due:Math.max(now,stops[0].at-2*minute),end:stops.at(-1).at};
}
export function journeyNotice(stops,lang,now){
  // Never tell a rider to alight on the basis of a timer. Missed reminders expire.
  const current=stops.find(s=>s.at>now);
  if(!current || current.at-now>2*minute)return null;
  const next=stops.find(s=>s.i>current.i);
  const pick=(en,zh,ms,ta)=>({"zh-Hans":zh,ms,ta})[lang]||en;
  const title=next?pick("Check your transfer","请确认换乘站","Semak pertukaran","மாறும் இடத்தைச் சரிபார்க்கவும்"):
    pick("Check your stop","请确认下车站","Semak hentian anda","நிறுத்தத்தைச் சரிபார்க்கவும்");
  const time=new Date(current.at).toLocaleTimeString("en-GB",{timeZone:"Asia/Singapore",hour:"2-digit",minute:"2-digit"});
  const body=current.line+" · "+current.stop+" ~"+time+(next?" → "+next.line:"")+
    pick(". Estimated time. Check the signs.", "。预计时间，请留意站牌。", ". Anggaran masa. Semak papan tanda.", ". நேரம் மதிப்பீடு மட்டுமே. பலகையைப் பார்க்கவும்.");
  return {title,body,journey:true,expires:Math.min(current.at,now+75000)};
}