// Test copy only: opens pages at a width and lists what runs off the side, is cut short or is too small to press.
export const dynamic = "force-dynamic";
export async function GET(q: Request) {
  const u = new URL(q.url).searchParams, w = +(u.get("w") || 320), p = (u.get("p") || "/").split(","), act = u.get("act") || "", min = +(u.get("min") || 38);
  return new Response(`<!doctype html><meta charset=utf-8><title>working</title><style>body{font:12px/1.4 monospace;margin:8px;columns:3}iframe{border:0;position:fixed;left:-9000px;top:0;width:${w}px;height:740px}h3{margin:8px 0 2px}p{margin:0;break-inside:avoid}</style><body><script>
const P=${JSON.stringify(p)},W=${w},nap=n=>new Promise(r=>setTimeout(r,n));
const role=${JSON.stringify(u.get("role") || "")};async function be(){if(!role)return;const [act,trade]=role.split(':');const r=await fetch('/api/test',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({act:act==='clinic'?'role-clinic':act==='proveo'?'role-proveo':'blank',trade})}).then(r=>r.json());const id=(r.go||'').split('/')[2]||'';for(let i=0;i<P.length;i++)P[i]=P[i].replace('ID',id);if(!r.ok)document.title='role '+JSON.stringify(r)}
const name=e=>e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'')+' "'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||'').trim().replace(/\\s+/g,' ').slice(0,40)+'"';
async function one(x){const [src,more]=x.split('~');const act=more||${JSON.stringify(act)};const f=document.createElement('iframe');f.src=src;document.body.append(f);await new Promise(r=>f.onload=r);await nap(900);const miss=[];const d=f.contentDocument,v=f.contentWindow;for(const a of act?act.split(';;'):[]){const e=d.querySelector(a);if(e){e.click();await nap(450)}else console.log('no '+a),miss.push('!! no '+a)}
const pan=d.querySelector('.panel');if(pan&&pan.scrollWidth>pan.clientWidth+1)miss.push('!! panel sideways '+pan.scrollWidth);for(let y=0;y<d.documentElement.scrollHeight;y+=500){v.scrollTo(0,y);await nap(30)}
const out=[...miss],sw=d.documentElement.scrollWidth;if(sw>W)out.push('!! PAGE SCROLLS SIDEWAYS '+sw);
const clip=e=>{for(let p=e.parentElement;p&&p!==d.body;p=p.parentElement){const o=v.getComputedStyle(p);if(/(hidden|auto|scroll|clip)/.test(o.overflowX))return true}return false};
for(const e of d.body.querySelectorAll('*')){if(e.closest('svg')||e.closest('[aria-hidden=true]')||/VERCEL|SCRIPT|STYLE/.test(e.tagName))continue;const r=e.getBoundingClientRect(),c=v.getComputedStyle(e);if(!r.width||!r.height||c.visibility==='hidden')continue;
if((r.right>W+1||r.left<-1)&&!clip(e)&&c.position!=='fixed')out.push('side '+Math.round(r.left)+'..'+Math.round(r.right)+' '+name(e));
const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(own&&e.scrollWidth>e.clientWidth+2&&c.display!=='inline'&&/(hidden|clip)/.test(c.overflowX)&&c.textOverflow!=='ellipsis')out.push('cut '+e.scrollWidth+'>'+e.clientWidth+' '+name(e));
if(own&&parseFloat(c.fontSize)<12)out.push('tiny '+c.fontSize+' '+name(e));
if(e.matches('button,a[href],input:not([type=hidden]),select,textarea,summary')&&(r.height<${min}||r.width<${min})){const t=e.matches('input')?e.closest('label'):null,b=t?t.getBoundingClientRect():r;if((b.height<${min}||b.width<${min})&&!(e.tagName==='A'&&c.display==='inline'))out.push('small '+Math.round(b.width)+'x'+Math.round(b.height)+' '+name(e))}}
f.remove();return out}
(async()=>{await be();for(const x of P){let o;try{o=await one(x)}catch(e){o=['ERR '+e.message]}const h=document.createElement('h3');h.textContent=x+(o.length?'':' ok');document.body.append(h);for(const l of [...new Set(o)].slice(0,40)){const e=document.createElement('p');e.textContent=l;document.body.append(e)}}document.title='MEASURED';const z=document.createElement('p');z.textContent='MEASURED';document.body.append(z)})()</script>`, { headers: { "content-type": "text/html" } });
}
