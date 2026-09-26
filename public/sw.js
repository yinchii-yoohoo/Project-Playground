/* Device-local offline shell only. Never cache APIs, authentication or third-party responses. */
const CACHE = "jai-shell-v4";
const core = ["/", "/manifest-v4.webmanifest", "/pwa-192-v4.png", "/pwa-512-v4.png", "/favicon-v4.png", "/apple-touch-icon-v4.png", ...["apple.svg","appletv.svg","claude.svg","disneyplus.png","hbomax.svg","iqiyi.svg","monomax.png","netflix.svg","openai.svg","spotify.svg","viu.svg","wetv.svg","youtube.svg"].map(name=>`/brands/${name}`)];
function isAsset(url) {
  return url.origin === self.location.origin && (/^\/assets\/.+\.(js|css|woff2?)$/.test(url.pathname) || /^\/(brands\/[^/]+|jai-icon(?:-v2|-v4)?|favicon(?:-v2|-v4)?|pwa-[^/]+|apple-touch-icon(?:-v2|-v4)?)\.(svg|png)$/.test(url.pathname) || /^\/manifest(?:-v2|-v4)?\.webmanifest$/.test(url.pathname));
}
async function remember(request, response) {
  if (!response.ok || response.redirected) return;
  const url = new URL(typeof request === "string" ? request : request.url, self.location.origin);
  if (url.pathname === "/") {
    const html = await response.clone().text();
    if (!html.includes("Money, made visible.")) return;
  }
  await (await caches.open(CACHE)).put(request, response.clone());
}
self.addEventListener("install", event => {
  event.waitUntil(Promise.all(core.map(async path => {
    try { await remember(path, await fetch(path, {cache:"reload"})); } catch { /* Retry on next visit. */ }
  })).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", event => event.waitUntil((async()=>{
  for (const name of await caches.keys()) if (name.startsWith("jai-shell-") && name!==CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener("message", event => {
  if (event.data?.type !== "WARM_CACHE" || !Array.isArray(event.data.urls)) return;
  event.waitUntil(Promise.all(event.data.urls.filter(value => {
    try { return typeof value === "string" && isAsset(new URL(value)); } catch { return false; }
  }).slice(0,200).map(async url => {
    try { await remember(url, await fetch(url)); } catch { /* Offline; keep existing cache. */ }
  })));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const shell = request.mode === "navigate" && url.pathname === "/" && !url.search;
  if (!shell && !isAsset(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!shell) { const saved = await cache.match(request); if (saved) return saved; }
    try {
      const response = await fetch(request);
      if (response.status >= 500) { const saved=await cache.match(shell?"/":request); if(saved)return saved; }
      event.waitUntil(remember(shell?"/":request, response));
      return response;
    } catch {
      return (await cache.match(shell?"/":request)) ?? new Response("Open JAI online once to prepare offline access.", {status:503, headers:{"Content-Type":"text/plain"}});
    }
  })());
});
