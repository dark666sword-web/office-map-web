/* خدمة التخزين المؤقت: فتح فوري من الكاش ثم تحديثه بالخلفية */
var CACHE = 'office-map-v2';
var CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    // cache:'reload' لضمان جلب أحدث الملفات من الخادم
    return c.addAll(CORE.map(function(u){ return new Request(u, {cache:'reload'}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf('office-map-') === 0 && k !== CACHE; })
      .map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var u = new URL(req.url);
  var same = u.origin === self.location.origin;
  var lib = /(^|\.)cdnjs\.cloudflare\.com$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0);
  if(!same && !lib) return;   // الخرائط وFirebase API وغيرها تمر مباشرة للشبكة

  var opened = caches.open(CACHE);
  var network = (same ? fetch(req.url, {cache:'no-cache', credentials:'same-origin'}) : fetch(req));
  var update = network.then(function(res){
    if(res && (res.ok || res.type === 'opaque')){
      var copy = res.clone();
      return opened.then(function(c){ return c.put(req, copy); }).then(function(){ return res; }, function(){ return res; });
    }
    return res;
  });
  e.waitUntil(update.catch(function(){}));
  e.respondWith(opened.then(function(c){
    return c.match(req, {ignoreSearch: req.mode === 'navigate'}).then(function(cached){
      if(cached) return cached;
      return update.catch(function(){
        return req.mode === 'navigate' ? c.match('index.html') : Response.error();
      });
    });
  }));
});
