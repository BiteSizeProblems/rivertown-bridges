/* Keeps a whole copy of the game on the device, so it plays without internet.
   A new version downloads completely in the background, and is then marked as the one to use.
   The next time the game is opened, it opens that one. A game being played is never swapped,
   and this file never touches saved games. */
var VERSION='1201677ed4',PRE='bridge-game-',NAME=PRE+VERSION,MARK='bridge-current',FILES=["index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/fredoka.woff2", "fonts/newsreader-italic.woff2", "fonts/newsreader.woff2", "fonts/overpass.woff2"];
function current(){return caches.open(MARK).then(function(c){return c.match('current')}).then(function(r){return r?r.text():NAME})}
self.addEventListener('install',function(e){
 e.waitUntil(caches.open(NAME).then(function(c){return Promise.all(FILES.map(function(f){
  /* the version in the address gets past any older copy held on the way */
  return fetch(f+'?v='+VERSION,{cache:'reload'}).then(function(r){
   if(!r.ok)throw new Error(f+' '+r.status);
   if(f!=='index.html')return c.put(f,r);
   return r.text().then(function(t){
    if(t.indexOf('data-version="'+VERSION+'"')<0)throw new Error('the page is from another version');
    return c.put(f,new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}}))})})}))})
  /* only a complete copy is ever marked; a broken download is thrown away and tried again later */
  .then(function(){return caches.open(MARK)}).then(function(c){return c.put('current',new Response(NAME))})
  .catch(function(x){return current().then(function(n){return n===NAME?0:caches.delete(NAME)}).then(function(){throw x})}))});
self.addEventListener('activate',function(e){
 e.waitUntil(current().then(function(now){return caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf(PRE)===0&&n!==now}).map(function(n){return caches.delete(n)}))})}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
 if(e.request.method!=='GET')return;
 var u=new URL(e.request.url),root=new URL('./',self.location).pathname;
 if(u.origin!==self.location.origin||u.pathname.indexOf(root)!==0)return;
 var f=u.pathname.slice(root.length)||'index.html';
 if(FILES.indexOf(f)<0)return;
 e.respondWith(current().then(function(n){return caches.open(n)}).then(function(c){return c.match(f)}).catch(function(){}).then(function(r){return r||fetch(e.request)}))});
