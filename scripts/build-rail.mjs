import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { unzipSync } from "fflate";
import { parse } from "csv-parse/sync";
import { datamall } from "../api/_lib.js";
import { stationKey } from "../api/_raptor.js";

const seconds = value => {
  if (!/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(value)) return NaN;
  const [h,m,s] = value.split(":").map(Number);
  return h*3600+m*60+s;
};

export function compileRail(bytes) {
  const tables = new Map();
  const files = unzipSync(bytes,{filter: f=>/^(?:.*\/)?(stops|routes|trips|stop_times|calendar|calendar_dates|frequencies|transfers)\.txt$/i.test(f.name)});
  for (const [path,data] of Object.entries(files)) tables.set(path.split("/").pop().toLowerCase(),data);
  const rows = name => {
    const data = tables.get(name+".txt");
    return data ? parse(data,{columns:true,bom:true,trim:true,skip_empty_lines:true}) : [];
  };
  const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  const calendar = rows("calendar").map(r=>[r.service_id,r.start_date,r.end_date,days.map(d=>r[d]).join("")]);
  const exceptions = rows("calendar_dates").map(r=>[r.service_id,r.date,r.exception_type]);
  const routes = new Map(rows("routes").filter(r=>["1","2","400","401","402"].includes(r.route_type))
    .filter(r=>!/\bLRT\b|light rail/i.test(r.route_long_name))
    .map(r=>[r.route_id,r.route_short_name || r.route_id]));
  const stops = new Map(rows("stops").map(r=>[r.stop_id,r]));
  const station = id => {
    const s = stops.get(id);
    const parent = stops.get(s?.parent_station);
    return stationKey(parent?.stop_name || s?.stop_name);
  };
  const transfers = {};
  for (const r of rows("transfers")) {
    const at = station(r.from_stop_id);
    if (!at || at!==station(r.to_stop_id) || r.from_stop_id===r.to_stop_id) continue;
    if (r.transfer_type==="3") transfers[at]=86400;
    else if (Number(r.min_transfer_time)>0) transfers[at]=Math.max(transfers[at]||0,+r.min_transfer_time);
  }
  const trips = new Map(rows("trips").filter(t=>routes.has(t.route_id))
    .map(t=>[t.trip_id,{line:routes.get(t.route_id),service:t.service_id,times:[],freq:[]}]));
  for (const f of rows("frequencies")) trips.get(f.trip_id)?.freq.push(f);
  for (const t of rows("stop_times")) {
    const trip = trips.get(t.trip_id);
    if (trip) trip.times.push(t);
  }
  const groups = new Map();
  for (const trip of trips.values()) {
    const t = trip.times.sort((a,b)=>a.stop_sequence-b.stop_sequence);
    if (t.length<2) continue;
    const names=t.map(r=>station(r.stop_id));
    const points=t.map(r=>{
      const s=stops.get(r.stop_id);
      return [+s?.stop_lat,+s?.stop_lon];
    });
    const times=t.flatMap(r=>[seconds(r.arrival_time||r.departure_time),seconds(r.departure_time||r.arrival_time)]);
    if (names.some(n=>!n) || times.some((v,i)=>!Number.isFinite(v)||v<times[i-1]) ||
        points.some(([lat,lng])=>!(lat>1 && lat<1.6 && lng>103 && lng<105))) continue;
    const key=JSON.stringify([trip.line,t.map(r=>[r.stop_id,r.pickup_type,r.drop_off_type])]);
    if (!groups.has(key)) groups.set(key,{line:trip.line,names,points,
      board:t.map(r=>!Number(r.pickup_type)),alight:t.map(r=>!Number(r.drop_off_type)),runs:[]});
    const {runs}=groups.get(key);
    if (!trip.freq.length) runs.push([trip.service,times]);
    // Frequency departures are only candidates. OneMap checks both halves before display.
    for (const f of trip.freq) {
      const step=+f.headway_secs, end=seconds(f.end_time);
      if (!(step>=30 && end<=172800)) continue;
      for (let dep=seconds(f.start_time);dep<end;dep+=step)
        runs.push([trip.service,times.map(v=>v+dep-times[1])]);
    }
  }
  const patterns=[...groups.values()].filter(p=>p.runs.length);
  if (!patterns.length || !(calendar.length || exceptions.length)) throw Error("No usable timetable");
  return {patterns,calendar,exceptions,transfers};
}

async function download() {
  const signal=AbortSignal.timeout(30000);
  const data=await datamall("/GTFSScheduleTrain",signal);
  const url=new URL(data.value?.[0]?.Link || data.Link);
  if (url.protocol!=="https:" || !url.hostname.endsWith(".amazonaws.com")) throw Error("Unexpected download host");
  const r=await fetch(url,{signal,redirect:"error"});
  if (!r.ok) throw Error("Schedule unavailable");
  return new Uint8Array(await r.arrayBuffer());
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  let network=null, stage="download";
  try {
    if (!process.argv[2] && !process.env.LTA_ACCOUNT_KEY) {
      stage="missing LTA_ACCOUNT_KEY";
      throw Error(stage);
    }
    const bytes=process.argv[2] ? await readFile(process.argv[2]) : await download();
    stage="GTFS parsing";
    network=compileRail(bytes);
    console.log("[rail] Loaded",network.patterns.length,"train patterns");
  } catch {
    console.warn("[rail] No static timetable ("+stage+"). Using OneMap stop times.");
  }
  await writeFile(new URL("../api/_rail.gz",import.meta.url),gzipSync(JSON.stringify(network)));
}
