import { useId, type CSSProperties, type ReactNode } from "react";
import type { WorldId } from "@/lib/types";

// Six places, drawn in code so they stay sharp and light on a phone. All are 1200 by 700 with the main subject around x 920,
// which leaves room for the clinic's words on the left of a wide screen. On a phone the view is cropped to the subject.
const rnd = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
const f = (n: number) => +n.toFixed(1);
const sway = (deg: number, sec: number, delay: number, origin: string): CSSProperties => ({ "--sw": `${deg}deg`, animationDuration: `${sec}s`, animationDelay: `${delay}s`, transformOrigin: origin }) as CSSProperties;

function Sky({ id, h = 700, x = 930, y = 300, r = 120 }: { id: string; h?: number; x?: number; y?: number; r?: number }) {
  return (<>
    <defs><linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".55" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs>
    <rect x="-20" width="1240" height={h} fill={`url(#${id}k)`} />
    <circle cx={x} cy={y} r={r * 1.32} fill="var(--orb)" opacity=".28" /><circle cx={x} cy={y} r={r} fill="var(--orb)" />
  </>);
}

function Neem({ id }: { id: string }) {
  const r = rnd(77);
  // A neem leaf stem: a curved rib with pairs of small sickle-shaped leaflets.
  const leaflets = Array.from({ length: 7 }, (_, i) => { const y = 12 + i * 13, s = 1 - Math.abs(i - 3) * 0.09; return `M0 ${y}c${f(9 * s)} ${f(-7 * s)} ${f(23 * s)} ${f(-4 * s)} ${f(31 * s)} ${f(9 * s)}c${f(-12 * s)} ${f(2 * s)} ${f(-24 * s)} 0 ${f(-31 * s)} ${f(-9 * s)}M0 ${y}c${f(-9 * s)} ${f(-7 * s)} ${f(-23 * s)} ${f(-4 * s)} ${f(-31 * s)} ${f(9 * s)}c${f(12 * s)} ${f(2 * s)} ${f(24 * s)} 0 ${f(31 * s)} ${f(-9 * s)}`; }).join("");
  // Leaf stems all over the crown, then a fringe that hangs past its edge so the tree has no hard outline.
  const inner = Array.from({ length: 34 }, () => { const a = Math.PI * 2 * r(), d = Math.sqrt(r()); return { x: 930 + Math.cos(a) * d * 290, y: 190 + Math.sin(a) * d * 108, s: 0.7 + r() * 0.45, t: (r() - 0.5) * 60, light: r() > 0.5 }; });
  const fringe = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2 + r() * 0.1, low = Math.sin(a) > 0.1; return { x: 930 + Math.cos(a) * (low ? 356 : 306), y: 200 + Math.sin(a) * (low ? 96 : 122), s: 0.62 + r() * 0.38, t: low ? -Math.cos(a) * 26 : (Math.cos(a) > 0 ? -1 : 1) * (62 + r() * 40), light: i % 3 === 0 }; });
  const twigs = [...fringe, ...inner.sort((a, b) => a.y - b.y)].map((t, i) => ({ ...t, i }));
  return (<>
    <Sky id={id} x={690} y={330} r={74} />
    <path d="M-20 470c90-40 170-22 260-46s180-30 300-6 170 8 290-10 240-4 390 18v120H-20z" fill="var(--far)" />
    <rect x="-20" y="486" width="1240" height="96" fill="var(--mid)" /><path d="M-20 486h1240v14H-20z" fill="#fff" opacity=".35" />
    <g fill="var(--ground2)" opacity=".28">{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${20 + i * 96} 582v-34a14 14 0 0 1 28 0v34z`} />)}</g>
    <rect x="-20" y="580" width="1240" height="130" fill="var(--ground)" /><ellipse cx="930" cy="622" rx="330" ry="34" fill="var(--ground2)" opacity=".4" />
    <path d="M884 622c14-86 8-150-6-214-8-36-42-70-92-98 52 10 92 34 116 66 0-46-14-92-40-130 40 26 64 70 74 122 14-60 44-104 94-136-30 46-44 96-44 146 30-38 74-62 130-72-60 34-96 76-104 128-10 66-8 120 12 188z" fill="var(--f3)" />
    <ellipse cx="930" cy="196" rx="318" ry="136" fill="var(--f1)" /><ellipse cx="760" cy="246" rx="136" ry="78" fill="var(--f1)" /><ellipse cx="1106" cy="240" rx="142" ry="80" fill="var(--f1)" /><ellipse cx="900" cy="142" rx="196" ry="82" fill="var(--f2)" opacity=".35" />
    <defs><path id={`${id}l`} d={leaflets} /></defs>
    {twigs.map((t) => <g key={t.i} transform={`translate(${f(t.x)} ${f(t.y)}) rotate(${f(t.t)}) scale(${f(t.s)})`}><g className="sway" style={sway(5, 5 + (t.i % 5), -t.i * 0.7, "0 0")}><use href={`#${id}l`} fill={t.light ? "var(--f2)" : "var(--f1)"} stroke={t.light ? "none" : "var(--f2)"} strokeWidth=".6" /></g></g>)}
    <g><path d="M756 612h196v14H756z" fill="var(--f3)" /><path d="M770 626v44M938 626v44M770 646h168" stroke="var(--f3)" strokeWidth="9" /><path d="M756 612l12-6h196l-12 6z" fill="var(--ground2)" /></g>
    <g transform="translate(1066 606)"><ellipse cx="0" cy="62" rx="52" ry="9" fill="var(--ground2)" opacity=".6" /><path d="M-26 0c-34 14-34 62 0 62h52c34 0 34-48 0-62z" fill="#c4552d" /><path d="M-20-10h40l8 12h-56z" fill="#a8421a" /><path d="M-34 26c20 7 48 7 68 0" stroke="#fff" strokeWidth="3" fill="none" opacity=".6" /></g>
  </>);
}

function Kite({ x, y, s, a, c1, c2, i, tail = true }: { x: number; y: number; s: number; a: number; c1: string; c2: string; i: number; tail?: boolean }) {
  return (<g transform={`translate(${x} ${y})`}><g className="drift" style={{ animationDuration: `${9 + i * 1.7}s`, animationDelay: `${-i * 2.3}s` }}><g transform={`rotate(${a}) scale(${s})`}>
    {tail && <g className="sway" style={sway(9, 3.4 + i * 0.4, -i, "0 118px")}><path d="M0 118c14 30-14 46 0 78s-12 48 2 80" fill="none" stroke={c2} strokeWidth="5" /><path d="M-14 160l28 12-28 12zM14 210l-28 12 28 12zM-13 258l28 12-28 12z" fill={c1} /></g>}
    <path d="M0-118L92 0 0 118-92 0z" fill={c1} /><path d="M0-118L92 0H-92z" fill={c2} /><path d="M0 118L46 59 0 0-46 59z" fill={c2} /><circle cx="0" cy="-42" r="21" fill={c1} />
    <path d="M0-118V118M-92 0Q0-66 92 0" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3" />
  </g></g></g>);
}
function Kites({ id }: { id: string }) {
  const roof = (x: number, w: number, h: number, c: string, k: number) => <g key={k}><rect x={x} y={700 - h} width={w} height={h} fill={c} /><rect x={x - 6} y={700 - h} width={w + 12} height="12" fill="#fff" opacity=".35" />{Array.from({ length: Math.floor(w / 58) }, (_, i) => <rect key={i} x={x + 18 + i * 58} y={700 - h + 40} width="26" height="40" rx="13" fill="var(--orb)" opacity=".7" />)}</g>;
  return (<>
    <Sky id={id} x={1010} y={420} r={86} />
    <g className="cloud" fill="#fff" opacity=".5"><path d="M60 170h190a34 34 0 0 0-18-62 58 58 0 0 0-106-18 44 44 0 0 0-66 80zM520 90h130a24 24 0 0 0-12-44 40 40 0 0 0-74-12 30 30 0 0 0-44 56z" /></g>
    <path d="M-20 600h60v-60h70v30h50v-70h80v50h90v-40h60v60h80v-90h70v70h90v-50h60v40h80v-80h90v60h70v-40h80v70h60v-50h90v240H-20z" fill="var(--far)" />
    {roof(-20, 210, 130, "var(--ground2)", 1)}{roof(230, 200, 96, "var(--mid)", 2)}{roof(470, 230, 150, "var(--ground)", 3)}{roof(720, 190, 104, "var(--mid)", 4)}{roof(930, 290, 142, "var(--ground2)", 5)}
    <g fill="#1d2430"><rect x="544" y="508" width="64" height="42" rx="8" /><path d="M540 550h72M556 550v10M596 550v10" stroke="#1d2430" strokeWidth="6" /></g>
    <g transform="translate(1040 558)"><path d="M-44 0h88M-34 0v-60M34 0v-60M-34-60h68" stroke="#fff" strokeOpacity=".7" strokeWidth="4" fill="none" /><path className="sway" style={sway(6, 3, 0, "0 -60px")} d="M-28-60h26v34h-26zM6-60h22v26H6z" fill="var(--f2)" /></g>
    {/* two children on the terrace, holding the string */}
    <g fill="none" stroke="#fff" strokeWidth="1.6" opacity=".85"><path d="M826 566C850 470 880 420 914 372" /><path d="M790 570C700 470 640 380 604 296" /></g>
    <g transform="translate(812 596)"><path d="M-10 0c0-26 4-36 12-36s12 10 12 36z" fill="var(--f1)" /><circle cx="2" cy="-46" r="10" fill="#7a4a2d" /><path d="M8-28l8-8" stroke="#7a4a2d" strokeWidth="6" strokeLinecap="round" /><path d="M-8-50a10 10 0 0 1 20 0z" fill="#1d1410" /></g>
    <g transform="translate(776 596)"><path d="M-10 0c0-20 4-29 11-29s11 9 11 29z" fill="var(--f2)" /><circle cx="1" cy="-38" r="9" fill="#8c5a38" /><path d="M6-22l8-6" stroke="#8c5a38" strokeWidth="5" strokeLinecap="round" /><path d="M-9-41a10 10 0 0 1 20 0l3 9h-4l-2-7h-13z" fill="#1d1410" /></g>
    <Kite x={914} y={232} s={1.18} a={14} c1="var(--f1)" c2="var(--f2)" i={0} /><Kite x={604} y={210} s={0.62} a={-16} c1="var(--f3)" c2="var(--f1)" i={1} /><Kite x={1110} y={120} s={0.5} a={24} c1="var(--f2)" c2="var(--f3)" i={2} /><Kite x={740} y={92} s={0.34} a={-8} c1="#fff" c2="var(--f1)" i={3} tail={false} /><Kite x={1130} y={318} s={0.36} a={-20} c1="var(--f3)" c2="#fff" i={4} />
  </>);
}

function Lotus({ id }: { id: string }) {
  const petal = "M0 0C-46-42-52-128 0-196 52-128 46-42 0 0z";
  const flower = (x: number, y: number, s: number, open: boolean, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
      {(open ? [-78, 78, -58, 58] : [-34, 34]).map((a) => <path key={a} className="petal" style={{ "--a": `${a}deg` } as CSSProperties} d={petal} fill="var(--f1)" transform={`rotate(${a})`} />)}
      {(open ? [-38, 38, -20, 20] : [-16, 16]).map((a) => <path key={a} className="petal" style={{ "--a": `${a}deg` } as CSSProperties} d={petal} fill="var(--f2)" transform={`rotate(${a}) scale(.97)`} />)}
      <path d={petal} fill={open ? "#fff" : "var(--f2)"} opacity={open ? 0.92 : 1} />
      {(open ? [-78, 78, -58, 58, -38, 38, -20, 20, 0] : [0]).map((a) => <path key={a} d="M0-20C-3-80-3-130 0-168" transform={`rotate(${a})`} stroke="var(--f1)" strokeOpacity=".4" strokeWidth="2.5" fill="none" />)}
      {open && [-34, -17, 0, 17, 34].map((a) => <circle key={a} cx={a} cy={-14 - Math.abs(a) * 0.1} r="6" fill="#ffc83d" />)}
    </g>);
  const pad = (x: number, y: number, w: number, k: number, dark = false) => <g key={k} className="bob" style={{ animationDelay: `${-k * 1.3}s` }}><path d={`M${x} ${y}L${x + w * 0.96} ${f(y - w * 0.07)}A${w} ${f(w * 0.27)} 0 1 1 ${f(x + w * 0.8)} ${f(y - w * 0.165)}z`} fill={dark ? "var(--ground2)" : "var(--f3)"} /><path d={`M${x} ${y}l${f(-w * 0.8)} ${f(-w * 0.06)}M${x} ${y}l${f(-w * 0.5)} ${f(w * 0.17)}M${x} ${y}l${f(w * 0.2)} ${f(w * 0.22)}M${x} ${y}l${f(w * 0.72)} ${f(w * 0.1)}M${x} ${y}l${f(-w * 0.28)} ${f(-w * 0.2)}`} stroke="#fff" strokeOpacity=".28" strokeWidth="2.5" /></g>;
  return (<>
    <Sky id={id} x={930} y={286} r={128} />
    <path d="M-20 424c80-54 150-30 230-62s150-40 240-6 130 10 220-22 160-20 230 14 160 20 320-6v110H-20z" fill="var(--far)" /><path d="M-20 440c120-26 230-8 360-22s210 10 330 6 230-22 550 6v50H-20z" fill="var(--mid)" />
    <defs><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ground)" /><stop offset="1" stopColor="var(--ground2)" /></linearGradient></defs>
    <rect x="-20" y="446" width="1240" height="264" fill={`url(#${id}w)`} />
    <g stroke="var(--orb)" strokeLinecap="round" opacity=".6">{[[930, 462, 190, 6], [905, 478, 130, 5], [956, 494, 160, 4], [920, 512, 90, 4], [420, 500, 90, 3], [250, 560, 120, 3], [640, 540, 70, 3], [120, 480, 60, 3]].map(([x, y, w, s], i) => <path key={i} className="glint" style={{ animationDelay: `${-i * 0.8}s` }} d={`M${x - w / 2} ${y}h${w}`} strokeWidth={s} />)}</g>
    {pad(560, 556, 92, 1, true)}{pad(300, 600, 120, 2, true)}{pad(1110, 548, 92, 3)}{pad(690, 626, 128, 4)}{pad(1150, 660, 130, 5)}{pad(80, 670, 130, 6)}{pad(440, 690, 120, 7)}{pad(930, 636, 190, 8)}
    <g opacity=".28" transform="translate(0 1244) scale(1 -1)">{flower(930, 622, 1.05, true, 1)}</g>
    <path d="M1112 552c-6-40 6-70 0-104M1016 566c10-30 0-60 14-90" stroke="var(--f3)" strokeWidth="7" fill="none" strokeLinecap="round" />{flower(1112, 460, 0.46, false, 3)}{flower(1030, 482, 0.3, false, 4)}
    <g className="bob">{flower(930, 622, 1.05, true, 2)}</g>
    <g className="fly" fill="none"><g transform="translate(760 380)"><path d="M0 0c26-22 50-18 52-10S24 6 0 0zM0 0c20-34 46-40 52-32S26-2 0 0z" fill="#fff" opacity=".8" /><path d="M-8 4l40 14" stroke="var(--hi)" strokeWidth="5" strokeLinecap="round" /><circle cx="-10" cy="3" r="5" fill="var(--hi)" /></g></g>
  </>);
}

function Mogra({ id }: { id: string }) {
  const strings: [number, number, number][] = [[560, 170, 0.62], [622, 262, 0.7], [690, 350, 0.8], [764, 250, 0.86], [846, 420, 1], [930, 330, 1.06], [1014, 460, 1], [1092, 290, 0.86], [1160, 390, 0.78]];
  return (<>
    <Sky id={id} x={900} y={250} r={190} />
    <defs>
      <g id={`${id}f`}>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="0" cy="-15" rx="8.6" ry="13" transform={`rotate(${i * 45})`} fill="var(--f1)" stroke="var(--f2)" strokeWidth="1.4" />)}{Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx="0" cy="-7" rx="6" ry="8.6" transform={`rotate(${i * 72 + 20})`} fill="var(--f1)" stroke="var(--f2)" strokeWidth="1.2" />)}<circle r="3.6" fill="var(--orb)" /></g>
      <g id={`${id}b`}><path d="M0 14C-9 8-9-8 0-18 9-8 9 8 0 14z" fill="var(--f1)" stroke="var(--f2)" strokeWidth="1.3" /><path d="M-5 11c3 6 7 6 10 0l-2 8h-6z" fill="var(--f3)" /></g>
    </defs>
    <rect x="500" y="-10" width="720" height="46" fill="var(--mid)" /><rect x="500" y="26" width="720" height="10" fill="var(--ground2)" opacity=".5" /><path d="M-20-10h540v30H-20z" fill="var(--mid)" opacity=".0" />
    {strings.map(([x, len, s], k) => { const n = Math.floor(len / (30 * s)); return (
      <g key={k} transform={`translate(${x} 34)`}><g className="sway" style={sway(2.6, 5 + (k % 4) * 0.8, -k * 0.9, "0 0")}>
        <path d={`M0 0V${len}`} stroke="var(--f3)" strokeWidth="3" />
        {Array.from({ length: n }, (_, i) => { const y = 22 + i * 30 * s, side = i % 2 ? 1 : -1, bud = (i + k) % 4 === 3; return bud ? <use key={i} href={`#${id}b`} transform={`translate(${side * 9 * s} ${f(y)}) rotate(${side * 60}) scale(${s})`} /> : <use key={i} href={`#${id}f`} transform={`translate(${side * 7 * s} ${f(y)}) rotate(${i * 31}) scale(${s})`} />; })}
        <g transform={`translate(0 ${len})`}><path d={`M0 0l${-7 * s} ${26 * s}M0 0v${32 * s}M0 0l${7 * s} ${26 * s}`} stroke="var(--f3)" strokeWidth="3" strokeLinecap="round" /></g>
      </g></g>); })}
    <path d="M-20 604h1240v110H-20z" fill="var(--ground)" /><path d="M-20 604h1240v12H-20z" fill="#fff" opacity=".18" />
    <g transform="translate(900 606)"><ellipse cx="0" cy="44" rx="224" ry="20" fill="var(--ground2)" opacity=".55" /><path d="M-206-10c10 50 90 56 206 56s196-6 206-56z" fill="#e8b23a" /><path d="M-206-10c40 22 372 22 412 0" stroke="#b67d17" strokeWidth="5" fill="none" /><ellipse cx="0" cy="-12" rx="206" ry="22" fill="#c98f22" />
      {Array.from({ length: 23 }, (_, i) => <use key={i} href={`#${id}${i % 6 === 5 ? "b" : "f"}`} transform={`translate(${f(-160 + ((i * 53) % 320))} ${f(-22 - ((i * 29) % 30) + Math.abs(-160 + ((i * 53) % 320)) * 0.1)}) rotate(${i * 47}) scale(1.15)`} />)}</g>
    {[[590, 640, 1], [1128, 664, 1.1], [660, 676, 0.9]].map(([x, y, s], i) => <use key={i} href={`#${id}f`} transform={`translate(${x} ${y}) scale(${s} ${s * 0.6})`} />)}
  </>);
}

function Sealink({ id }: { id: string }) {
  const pylon = (x: number, top: number, s: number, k: number) => {
    const deck = 486, n = 15;
    return (<g key={k}>
      <g stroke="var(--f1)" strokeWidth={2.4 * s} opacity=".9">{Array.from({ length: n }, (_, i) => { const y = top + 26 * s + i * 11 * s, d = (n - i) * 20 * s + 14; return <path key={i} className="cable" style={{ animationDelay: `${i * 0.06}s` }} pathLength={1} d={`M${x} ${f(y)}L${f(x - d)} ${deck}M${x} ${f(y)}L${f(x + d)} ${deck}`} />; })}</g>
      <path d={`M${x - 8 * s} ${top}h${16 * s}l${6 * s} ${190 * s}L${x + 46 * s} ${deck + 6}l${-14 * s} 92h${-20 * s}l${6 * s}-92L${x} ${top + 214 * s}l${-18 * s} ${deck + 6 - top - 214 * s}l${6 * s} 92h${-20 * s}l${-14 * s}-92L${x - 14 * s} ${top + 190 * s}z`} fill="var(--f1)" /><path d={`M${x} ${top}h${8 * s}l${6 * s} ${190 * s}L${x + 46 * s} ${deck + 6}l${-14 * s} 92h${-20 * s}l${6 * s}-92L${x} ${top + 214 * s}z`} fill="var(--f2)" />
    </g>);
  };
  return (<>
    <Sky id={id} x={760} y={350} r={96} />
    <path d="M-20 500V452h40v-40h36v26h30v-70h34v44h44v-22h30v56h40v-90h26v70h50v-44h30v64h44v-30h40v44h60v-60h30v40h46v-24h30v50h70v-36h40v36h520v40z" fill="var(--far)" />
    <defs><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ground)" /><stop offset="1" stopColor="var(--ground2)" /></linearGradient></defs>
    <rect x="-20" y="506" width="1240" height="204" fill={`url(#${id}w)`} />
    <g stroke="var(--orb)" strokeLinecap="round" opacity=".55">{[[760, 522, 170, 6], [742, 540, 110, 5], [780, 560, 140, 4], [752, 584, 80, 4], [300, 560, 100, 3], [1040, 610, 120, 3], [160, 620, 80, 3], [560, 640, 120, 3]].map(([x, y, w, s], i) => <path key={i} className="glint" style={{ animationDelay: `${-i * 0.9}s` }} d={`M${x - w / 2} ${y}h${w}`} strokeWidth={s} />)}</g>
    <g opacity=".85">{pylon(470, 268, 0.56, 1)}</g>{pylon(950, 96, 1.04, 2)}
    <path d="M-20 484h1240v15H-20z" fill="var(--f1)" /><path d="M-20 497h1240v8H-20z" fill="var(--f2)" />
    <g fill="var(--f2)">{[60, 180, 300, 640, 760].map((x) => <rect key={x} x={x} y="504" width="13" height="52" />)}</g>
    <g className="cars"><g fill="var(--f3)"><rect x="0" y="474" width="26" height="10" rx="4" /><rect x="190" y="472" width="38" height="12" rx="3" /></g><g fill="var(--hi)"><rect x="90" y="474" width="24" height="10" rx="4" /><rect x="330" y="474" width="26" height="10" rx="4" /></g></g>
    <g className="bob"><g transform="translate(1088 632)"><path d="M-66 0H66L46 28H-48z" fill="var(--hi)" /><path d="M-2-4V-104L54-12z" fill="var(--f3)" /><path d="M-8-4v-84L-46-12z" fill="#fff" /></g></g>
    <g className="bob" style={{ animationDelay: "-2s" }}><g transform="translate(640 594) scale(.5)"><path d="M-66 0H66L46 28H-48z" fill="var(--hi)" /><path d="M-2-4V-104L54-12z" fill="#fff" /></g></g>
    <g className="fly" fill="none" stroke="var(--hi)" strokeWidth="3.5" strokeLinecap="round" opacity=".7"><path d="M700 170c8-8 16-6 20 2 4-8 12-10 20-2M752 200c6-6 12-5 16 2 4-7 10-8 16-2M664 212c6-6 12-5 16 2 4-7 10-8 16-2" /></g>
  </>);
}

function Jaali({ id }: { id: string }) {
  // One tile of an eight-pointed star pattern, repeated inside an arch.
  const star = (r1: number, r2: number) => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, r = i % 2 ? r2 : r1; return `${i ? "L" : "M"}${f(40 + Math.sin(a) * r)} ${f(40 - Math.cos(a) * r)}`; }).join("") + "z";
  const arch = (x: number, y: number, w: number, h: number) => `M${x - w} ${y + h}V${y + w * 0.9}C${x - w} ${y + w * 0.36} ${x - w * 0.42} ${y + w * 0.3} ${x} ${y - w * 0.12}C${x + w * 0.42} ${y + w * 0.3} ${x + w} ${y + w * 0.36} ${x + w} ${y + w * 0.9}V${y + h}z`;
  return (<>
    <defs>
      <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".55" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient>
      <radialGradient id={`${id}g`} cx=".5" cy=".42" r=".62"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor="var(--orb)" /><stop offset="1" stopColor="var(--f3)" /></radialGradient>
      <pattern id={`${id}p`} width="80" height="80" patternUnits="userSpaceOnUse"><path d={star(33, 24)} fill="none" stroke="var(--f1)" strokeWidth="7" strokeLinejoin="round" /><path d="M40 0v9M40 71v9M0 40h9M71 40h9M0 0l19 19M80 0L61 19M0 80l19-19M80 80L61 61" stroke="var(--f1)" strokeWidth="7" /><path d={star(15, 8)} fill="var(--f1)" /><path d={star(33, 24)} fill="none" stroke="var(--f2)" strokeWidth="1.5" /></pattern>
      <clipPath id={`${id}a`}><path d={arch(920, 96, 232, 500)} /></clipPath><clipPath id={`${id}s`}><path d={arch(560, 236, 88, 360)} /></clipPath>
    </defs>
    <rect x="-20" width="1240" height="700" fill={`url(#${id}k)`} />
    <g stroke="var(--f2)" strokeOpacity=".35" strokeWidth="2">{[120, 220, 320, 420, 520].map((y, i) => <path key={y} d={`M-20 ${y}H1220M${(i % 2 ? 60 : 180)} ${y}v100M${(i % 2 ? 380 : 260)} ${y}v100M${(i % 2 ? 1180 : 460)} ${y}v100`} />)}</g>
    <path d={arch(920, 60, 266, 536)} fill="var(--far)" /><path d={arch(920, 80, 246, 516)} fill="var(--f1)" />
    <path d={arch(920, 96, 232, 500)} fill={`url(#${id}g)`} /><g clipPath={`url(#${id}a)`}><circle className="glow" cx="920" cy="330" r="120" fill="#fff" opacity=".55" /><rect x="640" y="40" width="560" height="560" fill={`url(#${id}p)`} /><path d="M920 60v560" stroke="var(--f1)" strokeWidth="12" /></g>
    <path d={arch(560, 212, 108, 384)} fill="var(--far)" /><path d={arch(560, 236, 88, 360)} fill={`url(#${id}g)`} opacity=".9" /><g clipPath={`url(#${id}s)`}><g transform="translate(560 236) scale(.62) translate(-560 -236)"><rect x="360" y="60" width="400" height="800" fill={`url(#${id}p)`} /></g></g>
    <rect x="-20" y="592" width="1240" height="120" fill="var(--ground)" /><path d="M-20 592h1240v10H-20z" fill="#fff" opacity=".25" />
    {/* the screen's light, falling on the floor */}
    <g className="glow" opacity=".75"><path d="M690 602h460l64 98H560z" fill="var(--orb)" opacity=".5" /><g fill="var(--ground)" opacity=".8">{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${730 + i * 78} 604l14 14 14-14 M${716 + i * 84} 640l20 18 20-18-20-16zM${690 + i * 92} 682l24 18 24-18-24-20z`} />)}</g></g>
    <g transform="translate(1168 600)"><path d="M-30 0h60l-8 64h-44z" fill="#b5532c" /><path d="M-34-8h68v14h-68z" fill="#93401e" /><g className="sway" style={sway(3, 6, 0, "0 0")}>{[-56, -30, -8, 16, 40, 62].map((a, i) => <path key={a} d={`M0 0C-14-40-12-${90 + (i % 3) * 14} 0-${128 + (i % 3) * 16}C14-${90 + (i % 3) * 14} 14-40 0 0z`} transform={`rotate(${a})`} fill={i % 2 ? "#2f7d5a" : "#4a9a6c"} />)}</g></g>
  </>);
}

const SCENES: Record<WorldId, (p: { id: string }) => ReactNode> = { neem: Neem, kites: Kites, lotus: Lotus, mogra: Mogra, sealink: Sealink, jaali: Jaali };
export function Scene({ world, className }: { world: WorldId; className?: string }) {
  const id = `w${useId().replace(/[^a-zA-Z0-9]/g, "")}`, S = SCENES[world];
  return <svg className={className} viewBox="0 0 1200 700" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false"><S id={id} /></svg>;
}
