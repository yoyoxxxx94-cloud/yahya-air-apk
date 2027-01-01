const C='yahya-air-v3';
const STATIC=/cdnjs\.cloudflare\.com|davidmegginson\.github\.io/;
const LIBS=['./lib/three.min.js','./lib/GLTFLoader.js','./lib/leaflet.js'];
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>c.addAll(LIBS.concat('./index.html'))).catch(()=>{}));
});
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
  if(STATIC.test(url.href)||/\/lib\/[^\/]+\.js$/.test(url.pathname)){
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
  // مجسمات الطائرات كبيرة ولا تتغير إلا برقم نسختها: من الكاش مباشرة
  if(/\/models\/.+\?v=/.test(url.href)){
    e.respondWith((async()=>{
      const hit=await caches.match(req);
      if(hit)return hit;
      try{
        const res=await fetch(req);
        if(res&&res.ok){const copy=res.clone();caches.open(C).then(async c=>{for(const k of await c.keys())if(k.url.split('?')[0]===url.href.split('?')[0])await c.delete(k);await c.put(req,copy);}).catch(()=>{});}
        return res;
      }catch(err){return Response.error();}
    })());
    return;
  }
  // الجوال: تُفتح اللعبة فورًا من النسخة المحفوظة، وتنزل الجديدة في الخلفية للمرة القادمة
  if(isNav&&/Android|iPhone|iPad/i.test(navigator.userAgent)){
    const main=new URL('./index.html',self.registration.scope).href;
    // رابط التحديث ?v=رقم: من الشبكة، ويُحفظ أيضًا مكان النسخة الأساسية
    const net=fetch(url.href,{cache:'no-cache'}).then(async res=>{
      if(res&&res.ok&&!res.redirected){const c=await caches.open(C);await c.put(main,res.clone());}
      return res;
    });
    e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{
      const hit=await caches.match(main);
      if(hit&&!url.searchParams.has('v'))return hit;
      try{return await net;}catch(err){return hit||Response.error();}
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
