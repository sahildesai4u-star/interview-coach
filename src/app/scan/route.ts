// Test copy only: opens every public page and everything it links to, and lists the city, the old year and broken links.
export const dynamic = "force-dynamic";
export async function GET() {
  return new Response(`<!doctype html><meta charset=utf-8><title>working</title><body style="font:13px monospace"><pre id=o></pre><script>
const seen=new Map(),bad=[],city=/navi[ -]?mumbai|नवी मुं|नवी मु/i,old=/(©|&copy;)\\s*(<[^>]*>)*\\s*2026/;
async function go(p,from){if(seen.has(p))return;seen.set(p,0);const r=await fetch(p),t=await r.text();seen.set(p,r.status);
if(r.status!==200)bad.push(p+' answers '+r.status+' from '+from);const m=t.match(new RegExp('.{0,60}('+city.source+').{0,40}','i'));if(m)bad.push(p+' city: '+m[0].slice(0,120));if(old.test(t))bad.push(p+' old year');
if(/text\\/html/.test(r.headers.get('content-type')||'')){const d=new DOMParser().parseFromString(t,'text/html');const ttl=d.title;if(ttl.length>65)bad.push(p+' title '+ttl.length);const y=d.querySelector('[data-year]');seen.set(p,r.status+(y?' year '+y.textContent:'')+' | '+ttl);
return [...d.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href').split('#')[0]).filter(h=>h&&!h.startsWith('/api/')&&!h.startsWith('/_next'))}
return []}
(async()=>{let q=[['/','start'],['/llms.txt','x'],['/sitemap.xml','x'],['/robots.txt','x'],['/nothing-here-x','x'],['/practice','x']];
const sm=await(await fetch('/sitemap.xml')).text();for(const m of sm.matchAll(/<loc>https:\\/\\/[^/]+([^<]*)/g))q.push([m[1]||'/','sitemap']);
while(q.length){const b=q.splice(0,6);const r=await Promise.all(b.map(([p,f])=>go(p,f).catch(e=>{bad.push(p+' '+e.message)})));r.forEach((l,i)=>(l||[]).forEach(h=>{if(!seen.has(h)&&seen.size+q.length<160&&!q.some(x=>x[0]===h))q.push([h,b[i][0]])}))}
const rd=await fetch('/navi-mumbai');document.getElementById('o').textContent='OLD GUIDE -> '+rd.url+' '+rd.status+'\\nBAD '+bad.length+'\\n'+bad.join('\\n')+'\\n\\n'+[...seen].map(x=>x.join(' ')).join('\\n');document.title='done'})()</script>`, { headers: { "content-type": "text/html" } });
}
