// Permet à Camí de s'ouvrir sans réseau.
// Fichiers du site : version en ligne d'abord, copie locale si le réseau est absent ou lent.
// lib/ et icons/ : copie locale d'abord. Si un fichier y change, augmenter le numéro de CACHE.
const CACHE='cami-1';
const FILES=['./','index.html','installation.html','style.css','app.js','pwa.js','manifest.webmanifest',
  'lib/leaflet.js','lib/leaflet.css','lib/images/layers.png','lib/images/layers-2x.png',
  'lib/fonts/fonts.css','lib/fonts/jost.woff2','lib/fonts/bodoni-moda.woff2',
  'icons/icon-192.png','icons/apple-touch-icon.png'];
const ROOT=new URL('./',self.location).href;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  // D'autres sites partagent la même adresse github.io : ne supprimer que les caches de Camí.
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cami-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const url=e.request.url.split(/[?#]/)[0];
  // Fonds de carte et calculs d'itinéraires : toujours en direct.
  if(e.request.method!=='GET'||!url.startsWith(ROOT))return;
  const path=url.slice(ROOT.length);
  if(!FILES.includes(path||'./'))return;
  e.respondWith(/^(lib|icons)\//.test(path)?localFirst(url):networkFirst(e,url));
});
async function localFirst(url){
  const c=await caches.open(CACHE);
  return await c.match(url)||fetch(url);
}
async function networkFirst(e,url){
  const c=await caches.open(CACHE),copy=await c.match(url);
  const online=fetch(url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(url,r.clone());return r});
  if(!copy)return online;
  e.waitUntil(online.catch(()=>{}));
  const late=new Promise(r=>setTimeout(r,2500,copy));
  return Promise.race([online.then(r=>r.ok?r:copy,()=>copy),late]);
}
