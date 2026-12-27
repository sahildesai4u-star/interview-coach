import type { Metadata } from "next";
export const metadata: Metadata = { title: "There is no page here", robots: { index: false } };
const LOOK = `
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;overflow-x:hidden;background:radial-gradient(900px 520px at 50% 108%,#0f4a39,transparent 70%),#07090e;color:#fff;font:400 18px/1.5 system-ui,sans-serif}
main{width:100%;max-width:560px;padding:40px 24px;text-align:center}svg{display:block;width:min(100%,380px);height:auto;margin:0 auto 34px}
h1{font-size:clamp(34px,8vw,48px);line-height:1.05;letter-spacing:-.035em;font-weight:700;margin:0 0 14px;text-wrap:balance}p{margin:0 0 30px;color:#aab3c4}
a{display:inline-block;background:#3ee6a8;color:#04150f;font-weight:650;text-decoration:none;padding:15px 26px;border-radius:12px;transition:transform .3s,background-color .2s}a:hover{background:#6ff0c0;transform:translateY(-2px)}a:focus-visible{outline:3px solid #d7ff45;outline-offset:3px}
@media (prefers-reduced-motion:no-preference){.down{animation:down 1.1s cubic-bezier(.3,1.25,.5,1) .15s both}.tag{transform-origin:190px 168px;animation:sway 3.6s ease-in-out 1.2s infinite}.eye{transform-origin:50% 230px;animation:blink 5s 2s infinite}.tail{transform-origin:277px 248px;animation:tail 2.4s ease-in-out infinite}}
@keyframes down{from{transform:translateY(-138px)}}@keyframes sway{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}@keyframes blink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}@keyframes tail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(9deg)}}`;
/** A shop with its shutter down and a cat outside. For an address that matches nothing. Customers' own sites show it too, so it carries no name, and "/" is the front page of whichever site it is on. */
export default function Missing() {
  return (<html lang="en-IN"><head><style dangerouslySetInnerHTML={{ __html: LOOK }} /></head><body><main>
    <svg viewBox="0 0 380 270" aria-hidden="true"><defs><clipPath id="door"><path d="M70 92h240v158H70z" /></clipPath></defs>
      <path d="M0 250h380" stroke="#1d5c48" strokeWidth="4" strokeLinecap="round" /><path d="M56 60h268v190H56z" fill="#1b2130" /><path d="M70 92h240v158H70z" fill="#05080c" />
      <g clipPath="url(#door)"><g className="down"><path d="M70 90h240v156H70z" fill="#12664c" />{[104, 122, 140, 158, 176, 194, 212, 230].map((y) => <path key={y} d={`M70 ${y}h240`} stroke="#0a3d2e" strokeWidth="4" />)}<path d="M70 240h240v10H70z" fill="#0a3d2e" /><rect x="166" y="236" width="48" height="9" rx="4.5" fill="#cfe9df" /></g></g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${46 + i * 36} 40h36v44a18 18 0 0 1-36 0z`} fill={i % 2 ? "#f4f6fb" : "#3ee6a8"} />)}<path d="M46 34h288v10H46z" fill="#0f4a39" />
      <g className="tag"><path d="M190 128l-30 24M190 128l30 24" stroke="#cfe9df" strokeWidth="2.500" fill="none" /><rect x="138" y="150" width="104" height="42" rx="8" fill="#ffce3a" /><path d="M156 164h68M168 178h44" stroke="#4a3500" strokeWidth="5" strokeLinecap="round" /></g>
      <path className="tail" d="M276 248c22 2 30-12 22-26" fill="none" stroke="#f0a45c" strokeWidth="8" strokeLinecap="round" /><path d="M240 250c-2-24 6-34 20-34s22 10 22 34z" fill="#f0a45c" /><path d="M238 214l1-17 10 8a20 20 0 0 1 14 0l10-8 1 17c3 14-7 20-18 20s-21-6-18-20z" fill="#f0a45c" /><g className="eye" fill="#2a1a08"><circle cx="249" cy="217" r="2.500" /><circle cx="263" cy="217" r="2.500" /></g><path d="M254 223h4l-2 2.500z" fill="#c4574f" />
    </svg>
    <h1>There is no page here</h1><p>The address may be mistyped, or the page has moved.</p><a href="/">Go to the front page</a>
  </main></body></html>);
}
