// Offline-Cache (v94): App sofort aus dem Cache starten, im Hintergrund die neue Fassung holen.
// Hat sich index.html geändert, bekommt die offene Seite eine Nachricht und lädt neu, solange sie noch startet.
const C="fit80-v55";
const FILES=["./","./index.html","./manifest.webmanifest","./icons/apple-touch-icon-180.png","./icons/fit80-icon-192.png","./icons/fit80-icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"no-cache"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const tag=r=>r&&(r.headers.get("etag")||r.headers.get("last-modified")||"");
self.addEventListener("fetch",e=>{const rq=e.request;if(rq.method!=="GET"||new URL(rq.url).origin!==location.origin)return;
  const nav=rq.mode==="navigate";const key=nav?"./index.html":rq;
  e.respondWith(caches.open(C).then(c=>c.match(key,{ignoreSearch:true}).then(hit=>{
    const net=fetch(nav?"./index.html":rq.url,{cache:"no-cache"}).then(r=>{if(r.ok){const cp=r.clone();
        e.waitUntil(c.put(key,cp).then(()=>{if(nav&&hit&&tag(hit)!==tag(r))return self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>cs.forEach(cl=>cl.postMessage({t:"fit80-update"})))}))}
      return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net.catch(()=>c.match("./index.html"));
  })))});
// Erinnerungen (v104): Push vom Cloudflare-Worker anzeigen, rote Zahl setzen, Antippen öffnet Fit 80
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data?e.data.text():""}}
  const nav=self.navigator,jobs=[self.registration.showNotification(d.title||"Fit 80",{body:d.body||"",tag:d.tag||"fit80",icon:"icons/fit80-icon-192.png",data:{url:"./#heute"}})];
  if(typeof d.badge==="number"&&nav&&nav.setAppBadge)jobs.push((d.badge>0?nav.setAppBadge(d.badge):nav.clearAppBadge()).catch(()=>{}));
  e.waitUntil(Promise.all(jobs))});
self.addEventListener("notificationclick",e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||"./#heute",self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c){c.navigate&&c.navigate(url).catch(()=>{});return c.focus()}}return self.clients.openWindow(url)}))});
