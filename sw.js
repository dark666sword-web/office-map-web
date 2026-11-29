/* خدمة التخزين المؤقت: تشغيل سريع وإمكانية فتح التطبيق بدون إنترنت */
var CACHE = 'office-map-v1';
var CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var u = new URL(req.url);
  var same = u.origin === self.location.origin;
  var lib = /(^|\.)cdnjs\.cloudflare\.com$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0);
  if(!same && !lib) return;   // الخرائط وFirebase API وغيرها تمر مباشرة للشبكة
  e.respondWith(
    fetch(req).then(function(res){
      if(res && (res.ok || res.type === 'opaque')){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(m){
        return m || (req.mode === 'navigate' ? caches.match('index.html') : Response.error());
      });
    })
  );
});
