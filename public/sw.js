// Service worker: makes the app open instantly and work as an installed app.
// - App shell + stop list: served from cache, refreshed in the background
// - Live data (/api/*): always from the network, never cached
// - Map tiles: cached as you browse (capped)

const VERSION = "gosg-v40";
const SHELL = [
  "/", "/index.html", "/planner.js", "/app.js", "/languages.js", "/festive.js", "/lastbus.js", "/roads.js", "/commute.js", "/smart.js", "/connections.js", "/focus.js", "/notify.mjs", "/departure.mjs", "/journey.mjs", "/manifest.webmanifest", "/stops.json", "/services.json",
  "/icons/icon-192.png", "/icons/apple-touch-icon.png",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
];
const TILES = "gosg-tiles";
const MAX_TILES = 400;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== TILES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
  const net = fetch(req).then((r) => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || (req.mode === "navigate" ? cache.match("/") : Response.error());
}

// The page and app code: newest from the network first, saved copy only when offline,
// so an old page never mixes with new code
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const r = await fetch(req);
    if (r.ok) cache.put(req, r.clone());
    return r;
  } catch {
    return (await cache.match(req, { ignoreSearch: req.mode === "navigate" })) || (req.mode === "navigate" ? cache.match("/") : Response.error());
  }
}

async function tile(req) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) {
    cache.put(req, r.clone());
    cache.keys().then((keys) => { if (keys.length > MAX_TILES) keys.slice(0, keys.length - MAX_TILES).forEach((k) => cache.delete(k)); });
  }
  return r;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === location.origin && url.pathname.startsWith("/api/")) {
    e.respondWith(fetch(req).catch(() =>
      new Response(JSON.stringify({ error: "You're offline" }), { status: 503, headers: { "content-type": "application/json" } })));
    return;
  }
  if (url.pathname.startsWith("/_vercel/")) return; // analytics: let it pass
  if (url.hostname === "www.onemap.gov.sg" && url.pathname.startsWith("/maps/tiles/")) {
    e.respondWith(tile(req).catch(() => Response.error()));
    return;
  }
  if (url.origin === location.origin && (req.mode === "navigate" || /\.(mjs|js|html|webmanifest)$/.test(url.pathname))) {
    e.respondWith(networkFirst(req));
    return;
  }
  if (url.origin === location.origin || ["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
});

self.addEventListener("push", event => {
  const msg=event.data?.json();
  if(!msg?.title || typeof msg.body!=="string")return;
  const late=msg.expires<Date.now();
  if(late && msg.journey)return;
  event.waitUntil(self.registration.showNotification(late?"Check current bus timings":msg.title,{
    body:late?"The estimate changed while you were offline. Open CanGo for fresh arrivals.":msg.body,
    icon:"/icons/icon-192.png", tag:msg.journey?"cango-ride":msg.test?"cango-test":"focus-"+msg.stop+"-"+msg.service,renotify:true,
    vibrate:[200,100,200],data:{journey:!!msg.journey,test:!!msg.test,stop:msg.stop,service:msg.service,walk:msg.walk,margin:msg.margin}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const data=e.notification.data;
  const target=data?.journey ? "/?rideNotice=1" : data?.test ? "/?alertTest=received" : data?.stop ? "/?"+new URLSearchParams(data) : "/";
  e.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    if(!tabs.length)return self.clients.openWindow(target);
    const tab=tabs[0];
    await tab.focus();
    if(data?.journey)tab.postMessage({type:"ride-notice"});
    if(data?.test)tab.postMessage({type:"test-received"});
    if(data?.stop)tab.postMessage({type:"open-focus",data});
  })());
});
