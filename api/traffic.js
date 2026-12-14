import { datamall, send, limited } from "./_lib.js";

// GET /api/traffic -> current road incidents (accidents, roadworks, heavy traffic, breakdowns...)
export default async function handler(req, res) {
  if (limited(req, res)) return;
  try {
    const d = await datamall(`/TrafficIncidents`);
    if (!Array.isArray(d.value)) throw new Error("Traffic unavailable");
    const incidents = d.value
      .map((i) => ({
        type: i.Type,
        time: String(i.Message || "").match(/^\((\d+\/\d+)\)(\d{1,2}:\d{2})/)?.slice(1).join(" "),
        lat: Number(i.Latitude),
        lng: Number(i.Longitude),
        message: String(i.Message || "").replace(/^\(\d+\/\d+\)\d{1,2}:\d{2}\s*/, ""), // drop "(22/10)08:15 "
      }))
      .filter((i) => Number.isFinite(i.lat) && Number.isFinite(i.lng));
    send(res, 200, { incidents, asOf: Date.now() }, 120);
  } catch (e) {
    send(res, 502, { error: e.message });
  }
}
