// Slow data, simulated: every answer is fetched once at full speed and kept, then handed out at a set speed with a set delay per request.
let conf={kbps:0,rtt:0},kept=new Map(),log=[],active=0,free=0,last=0;const nap=n=>new Promise(r=>setTimeout(r,n));
self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{const m=e.data;if(m.set){conf=m.set;log=[];free=0}if(m.drop)kept=new Map();e.ports[0]?.postMessage({log:log.slice(),active,idle:performance.now()-last,kept:kept.size})});
async function take(req){const u=req.url.split("#")[0];if(kept.has(u))return kept.get(u);
 const r=await fetch(u,{cache:"reload",credentials:"include",headers:req.headers.get("rsc")?{rsc:"1"}:{}}),body=new Uint8Array(await r.arrayBuffer());await nap(5);
 const t=performance.getEntriesByName(u).at(-1),h=new Headers(r.headers);h.delete("content-encoding");h.delete("content-length");h.set("cache-control","no-store");
 const k={body,wire:(t&&t.encodedBodySize)||body.length,h,status:r.status};if(performance.getEntries().length>150)performance.clearResourceTimings();kept.set(u,k);return k}
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==location.origin||/^\/(bench|bench-sw\.js|api\/)/.test(u.pathname))return;
 e.respondWith((async()=>{active++;last=performance.now();try{const k=await take(q);log.push([u.pathname+(q.headers.get("rsc")?"#rsc":""),k.wire,k.body.length,q.destination||"?"]);
  if(!conf.kbps){active--;last=performance.now();return new Response(k.body.slice(),{status:k.status,headers:k.h})}
  await nap(conf.rtt*(q.mode==="navigate"?4:1));const n=Math.max(1,Math.ceil(k.wire/2048)),per=Math.ceil(k.body.length/n);let i=0;
  return new Response(new ReadableStream({async pull(c){if(i>=n){c.close();active--;last=performance.now();return}const now=performance.now();free=Math.max(free,now)+(k.wire/n*8)/conf.kbps;const w=free-now;if(w>1)await nap(w);last=performance.now();c.enqueue(k.body.slice(i*per,++i*per))}},{highWaterMark:0}),{status:k.status,headers:k.h})}catch(x){active--;return new Response(String(x),{status:599})}})())});
