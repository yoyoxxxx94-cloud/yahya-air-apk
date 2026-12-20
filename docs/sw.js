const C='yahya-air-v3';
const STATIC=/cdnjs\.cloudflare\.com|davidmegginson\.github\.io/;
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==C).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.protocol!=='http:'&&url.protocol!=='https:')return;
  if(/open-meteo|overpass|version\.json/.test(url.href))return;
  const isNav=req.mode==='navigate';
  // مكتبات ومجالات ثابتة: من الكاش مباشرة دون انتظار الشبكة
  if(STATIC.test(url.href)){
    e.respondWith((async()=>{
      const hit=await caches.match(req,{ignoreSearch:true});
      if(hit)return hit;
      try{
        const res=await fetch(req);
        if(res&&(res.ok||res.type==='opaque')){const copy=res.clone();caches.open(C).then(c=>c.put(req,copy)).catch(()=>{});}
        return res;
      }catch(err){return Response.error();}
    })());
    return;
  }
  // بقية الملفات: الشبكة أولاً، ثم الكاش عند انقطاع الإنترنت
  e.respondWith((async()=>{
    try{
      const res=await fetch(req);
      if(res&&(res.ok||res.type==='opaque')){
        const copy=res.clone();
        caches.open(C).then(c=>c.put(req,copy)).catch(()=>{});
      }
      return res;
    }catch(err){
      const hit=await caches.match(req,{ignoreSearch:isNav});
      if(hit)return hit;
      if(isNav){const shell=await caches.match('./index.html',{ignoreSearch:true});if(shell)return shell;}
      return Response.error();
    }
  })());
});
