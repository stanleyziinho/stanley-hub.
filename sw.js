/* STANLEY HUB 4.1 — cache da interface, sem cache de transmissões. */
var CACHE_NAME='stanley-hub-shell-v41';
var BASE=new URL(self.registration.scope);
var HOME=new URL('index.html',BASE).href;
function isHome(url){
  return url.origin===BASE.origin &&
    (url.pathname===BASE.pathname||url.pathname===BASE.pathname+'index.html');
}
function readShell(){return caches.open(CACHE_NAME).then(function(c){return c.match(HOME);});}
function saveShell(response){
  if(response&&response.ok&&response.type!=='opaque'&&/text\/html/i.test(response.headers.get('content-type')||'')){
    return caches.open(CACHE_NAME).then(function(c){return c.put(HOME,response.clone());}).catch(function(){});
  }
  return Promise.resolve();
}
self.addEventListener('install',function(e){
  e.waitUntil(fetch(HOME,{cache:'no-store'}).then(saveShell).catch(function(){}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k.indexOf('stanley-hub-shell-')===0&&k!==CACHE_NAME;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function offlinePage(){
  return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stanley HUB</title><style>body{background:#061331;color:#fff;font:20px Arial;text-align:center;padding:12vh 20px}button{font:inherit;padding:12px 24px;border:1px solid #71b7ff;border-radius:10px;color:#fff;background:#16396a}</style><h1>STANLEY HUB</h1><p>Conectando à internet...</p><p>Na primeira abertura, aguarde a conexão do aparelho.</p><button onclick="location.reload()">Tentar novamente</button><script>var retry=setTimeout(function(){location.reload()},15000);window.addEventListener("online",function(){clearTimeout(retry);location.reload()});</script></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('fetch',function(e){
  var req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||req.mode!=='navigate'||!isHome(u))return;
  // The APK sends a timestamp each time; use one stable key solely for the shell.
  var network=fetch(req,{cache:'no-store'}).then(function(r){
    if(!r.ok)throw Error('HTTP');
    return saveShell(r).then(function(){return r;});
  });
  e.waitUntil(network.then(function(){},function(){}));
  e.respondWith(new Promise(function(resolve){
    var done=false;
    function deliver(r){if(!done){done=true;clearTimeout(timer);resolve(r);}}
    function fallback(){readShell().then(function(r){deliver(r||offlinePage());},function(){deliver(offlinePage());});}
    var timer=setTimeout(fallback,6500);
    network.then(deliver,fallback);
  }));
});
