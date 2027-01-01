import {previewPush} from "./push-preview.mjs";
// Local frontend preview. Transit requests go to the same public CanGo API as production.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const mime = {".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".json":"application/json",".png":"image/png",".webmanifest":"application/manifest+json"};
createServer(async (req,res)=>{
  const url = new URL(req.url, "http://127.0.0.1:8745");
  if(url.pathname==="/api/departures" && req.headers.host==="127.0.0.1:8745") return previewPush(req,res);
  if(req.method !== "GET" || req.headers.host !== "127.0.0.1:8745") return res.writeHead(403).end();
  if(/^\/api\/(alerts|arrivals|crowd|crowdforecast|nearby|route|search|traffic|weather)$/.test(url.pathname)){
    try {
      const r=await fetch("https://cangosg.vercel.app"+url.pathname+url.search,{signal:AbortSignal.timeout(15000)});
      res.writeHead(r.status,{"Content-Type":"application/json"}).end(Buffer.from(await r.arrayBuffer()));
    } catch {res.writeHead(502).end("{}");}
    return;
  }
  if(url.pathname==="/_vercel/insights/script.js") return res.writeHead(204).end();
  const file=url.pathname==="/" ? "/index.html" : url.pathname;
  if(!/^\/(icons\/|times\/)?[\w.-]+$/.test(file))return res.writeHead(404).end();
  try{
    const body=await readFile(new URL("../public"+file,import.meta.url));
    res.writeHead(200,{"Content-Type":mime[extname(file)] || "application/octet-stream","Cache-Control":"no-cache"}).end(body);
  } catch {res.writeHead(404).end();}
}).listen(8745,"127.0.0.1",()=>console.log("CanGo preview at http://127.0.0.1:8745"));