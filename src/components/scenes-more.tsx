import type { CSSProperties } from "react";
import { f, rnd, Sky, sway } from "./scene-kit";

// Six more places on the same 1200 by 700 sheet, with the main subject around x 930. Each has one large movement of its own:
// a rangoli that draws itself, a tail that opens, a wheel that turns, a dance that circles, lamps that drift, rain that falls.
const delay = (s: number, more: CSSProperties = {}): CSSProperties => ({ animationDelay: `${f(s)}s`, ...more });
const ring = (n: number, r: number, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 360 + off, t = ((a - 90) * Math.PI) / 180; return { i, a: f(a), x: f(Math.cos(t) * r), y: f(Math.sin(t) * r) }; });
/** A closed line that swings in and out as it goes round, like the loops of a kolam. */
const loop = (r: number, swing: number, waves: number, off = 0) => Array.from({ length: 181 }, (_, i) => { const a = (i / 180) * Math.PI * 2, q = r + Math.cos(a * waves + off) * swing; return `${i ? "L" : "M"}${f(Math.sin(a) * q)} ${f(-Math.cos(a) * q)}`; }).join("") + "z";

export function Rangoli({ id }: { id: string }) {
  const leaf = (a: number, b: number, w: number) => `M0 ${-a}C${w} ${-a - (b - a) * 0.3} ${w * 0.8} ${-a - (b - a) * 0.75} 0 ${-b}C${-w * 0.8} ${-a - (b - a) * 0.75} ${-w} ${-a - (b - a) * 0.3} 0 ${-a}z`;
  const lamp = <g><ellipse cx="0" cy="3" rx="17" ry="12" fill="#9a4a24" /><ellipse cx="0" cy="0" rx="13" ry="8" fill="#5a2510" /><path className="flick" d="M0 2C-7-4-4-14 0-22 4-14 7-4 0 2z" fill="var(--f2)" /><path d="M0 1C-3-3-2-8 0-12 2-8 3-3 0 1z" fill="#fff6cf" /></g>;
  return (<>
    <defs><linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".55" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient>
      <radialGradient id={`${id}g`}><stop offset="0" stopColor="var(--orb)" stopOpacity=".85" /><stop offset="1" stopColor="var(--orb)" stopOpacity="0" /></radialGradient>
      <g id={`${id}m`}>{ring(10, 11).map((p) => <circle key={p.i} cx={p.x} cy={p.y} r="6.2" fill="var(--f2)" />)}<circle r="10" fill="var(--f2)" /><circle r="6" fill="#fff" opacity=".35" /></g></defs>
    <rect x="-20" width="1240" height="700" fill={`url(#${id}k)`} />
    <g stroke="var(--mid)" strokeOpacity=".2" strokeWidth="2" fill="none">{[90, 230, 370, 510, 650].map((y, i) => <path key={y} d={`M-20 ${y}H1220M${i % 2 ? 130 : 250} ${y}v140M${i % 2 ? 420 : 540} ${y}v140M${i % 2 ? 1150 : 700} ${y}v140`} />)}</g>
    <circle className="glow" cx="930" cy="352" r="400" fill={`url(#${id}g)`} opacity=".7" />
    <g transform="translate(140 742) scale(.52)" opacity=".5">{ring(16, 0).map((p) => <path key={p.i} d={leaf(170, 262, 34)} transform={`rotate(${p.a})`} fill={p.i % 2 ? "var(--f1)" : "var(--f2)"} />)}<path d={loop(148, 22, 8)} stroke="#fff" strokeWidth="9" fill="none" /></g>
    <g transform="translate(930 352)">
      {ring(40, 306).map((p) => <circle key={p.i} className="pop" style={delay(1.1 + p.i * 0.025, { transformOrigin: `${p.x}px ${p.y}px` })} cx={p.x} cy={p.y} r={p.i % 5 ? 5 : 9} fill={p.i % 5 ? "#fff" : "var(--f1)"} />)}
      {ring(16, 0).map((p) => <g key={p.i} transform={`rotate(${p.a})`}><path className="pop" style={delay(0.55 + p.i * 0.05)} d={leaf(178, 290, 38)} fill={p.i % 2 ? "var(--f1)" : "var(--f2)"} /><path className="pop" style={delay(0.75 + p.i * 0.05)} d={leaf(196, 262, 17)} fill={p.i % 2 ? "var(--f2)" : "#fff"} opacity=".85" /></g>)}
      <path className="draw" pathLength={1} d={loop(196, 24, 16)} stroke="#fff" strokeWidth="7" fill="none" strokeLinejoin="round" /><path className="draw" style={delay(0.35)} pathLength={1} d={loop(196, 24, 16, Math.PI)} stroke="var(--f3)" strokeWidth="7" fill="none" strokeLinejoin="round" />
      <g className="spin" style={{ animationDuration: "80s" }}>{ring(18, 148).map((p) => <g key={p.i} transform={`translate(${p.x} ${p.y})`}><g className="pop" style={delay(0.9 + p.i * 0.05)}><use href={`#${id}m`} transform="scale(1.12)" /></g></g>)}</g>
      <circle r="118" fill="var(--f3)" className="pop" style={delay(0.2)} /><path className="draw" style={delay(0.5)} pathLength={1} d={loop(98, 14, 8)} stroke="#fff" strokeWidth="6" fill="none" />
      <g className="spin back" style={{ animationDuration: "120s" }}>{ring(8, 0).map((p) => <g key={p.i} transform={`rotate(${p.a})`}><path className="pop" style={delay(0.3 + p.i * 0.06)} d={leaf(12, 92, 26)} fill="var(--f1)" /><path className="pop" style={delay(0.45 + p.i * 0.06)} d={leaf(18, 66, 11)} fill="#fff" opacity=".8" /></g>)}</g>
      <circle r="25" fill="var(--f2)" /><g transform="scale(1.25)">{lamp}</g>
      {ring(8, 252, 11.25).map((p) => <g key={p.i} transform={`translate(${p.x} ${p.y}) scale(.95)`}><g className="pop" style={delay(1.5 + p.i * 0.09)}>{lamp}</g></g>)}
    </g>
    {[[1160, 640, "var(--f1)"], [1086, 672, "var(--f2)"], [1192, 556, "var(--f3)"]].map(([x, y, c]) => <g key={String(x)} transform={`translate(${x} ${y})`}><circle r="36" fill="#b98a55" /><circle r="29" fill="#8a6136" /><circle r="25" fill={String(c)} /><path d="M-14-6a17 17 0 0 1 22-9" stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" strokeLinecap="round" /></g>)}
  </>);
}

export function Mor({ id }: { id: string }) {
  const rows = [{ n: 19, r: 388, w: 98, s: 1 }, { n: 16, r: 306, w: 90, s: 0.9 }, { n: 13, r: 226, w: 82, s: 0.76 }];
  const r = rnd(31), grass = Array.from({ length: 34 }, (_, i) => ({ i, x: 560 + i * 20 + r() * 12, h: 34 + r() * 46, b: (r() - 0.5) * 30 }));
  return (<>
    <Sky id={id} x={712} y={176} r={62} />
    <g className="cloud" fill="var(--far)" opacity=".75"><path d="M40 150h230a42 42 0 0 0-22-78 70 70 0 0 0-130-20 54 54 0 0 0-78 98zM1000 96h190a34 34 0 0 0-18-62 58 58 0 0 0-106-18 44 44 0 0 0-66 80z" /></g>
    <path d="M-20 486c100-64 190-36 290-74s180-22 260 14 170 4 260-24 220-20 430 34v90H-20z" fill="var(--far)" /><path d="M-20 536c140-50 270-20 400-44s240 8 380 0 260-26 460 20v80H-20z" fill="var(--mid)" />
    <rect x="-20" y="574" width="1240" height="136" fill="var(--ground)" /><ellipse cx="930" cy="640" rx="330" ry="30" fill="var(--ground2)" opacity=".55" />
    <g transform="translate(940 570) scale(.9)"><g className="sway" style={sway(1.3, 6, 0, "0 0")}>
      {rows.map((q, k) => Array.from({ length: q.n }, (_, i) => { const a = -q.w + (i / (q.n - 1)) * q.w * 2; return (
        <g key={`${k}${i}`} className="petal" style={delay(0.15 * k + Math.abs(i - (q.n - 1) / 2) * 0.035, { animationDuration: "1.9s" })} transform={`rotate(${f(a)})`}>
          <path d={`M0-40C${14 * q.s} ${-q.r * 0.4} ${26 * q.s} ${-q.r * 0.75} 0 ${-q.r - 44 * q.s}C${-26 * q.s} ${-q.r * 0.75} ${-14 * q.s} ${-q.r * 0.4} 0-40z`} fill={k % 2 ? "var(--f1)" : "var(--f2)"} opacity={k ? 0.92 : 0.82} /><path d={`M0-40V${-q.r}`} stroke="var(--f3)" strokeOpacity=".55" strokeWidth="2.5" />
          <g transform={`translate(0 ${-q.r}) scale(${q.s})`}><path d="M0-36C24-30 28 4 0 26-28 4-24-30 0-36z" fill="var(--f3)" /><path d="M0-27C18-22 20 2 0 18-20 2-18-22 0-27z" fill="var(--f1)" /><path className="shine" style={delay(-((i * 7 + k * 5) % 24) * 0.25)} d="M0-17C12-14 13 0 0 11-13 0-12-14 0-17z" fill="#112a63" /><circle cx="0" cy="-7" r="4" fill="#7fe3ff" /></g>
        </g>); }))}
    </g></g>
    <g stroke="#8a6a3a" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M912 628v34M912 662l-16 8M912 662l14 8M950 628v34M950 662l-14 8M950 662l16 8" /></g>
    <g className="sway" style={sway(2.2, 4.6, -1, "930px 630px")}>
      <defs><linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c55c9" /><stop offset="1" stopColor="#0b7c9c" /></linearGradient></defs>
      <path d="M930 646c-54 0-72-50-46-92 18-28 24-54 18-86-6-34 10-60 34-60 26 0 40 24 32 52-10 32-4 62 16 94 26 44 4 92-54 92z" fill={`url(#${id}b)`} /><path d="M902 566c14 14 44 14 58 0M898 590c18 16 50 16 68 0M902 614c16 14 44 14 60 0" stroke="#7fd8ff" strokeOpacity=".55" strokeWidth="4" fill="none" strokeLinecap="round" />
      <g stroke="#1c55c9" strokeWidth="3.5" strokeLinecap="round">{[-34, -18, 0, 18, 34].map((a) => <g key={a} transform={`rotate(${a} 936 416)`}><path d="M936 412v-46" /><circle cx="936" cy="360" r="6.5" fill="var(--f3)" stroke="none" /></g>)}</g>
      <path d="M914 436l-34 12 32 8z" fill="#d9b04a" /><ellipse cx="926" cy="434" rx="12" ry="8" fill="#fff" /><circle cx="924" cy="434" r="5" fill="#10183a" /><path d="M944 428c10 4 14 12 10 22" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
    <g stroke="var(--ground2)" strokeWidth="6" strokeLinecap="round" fill="none">{grass.map((g) => <path key={g.i} className="sway" style={sway(6, 3 + (g.i % 4) * 0.6, -g.i * 0.3, `${f(g.x)}px 706px`)} d={`M${f(g.x)} 706Q${f(g.x + g.b * 0.3)} ${f(706 - g.h * 0.6)} ${f(g.x + g.b)} ${f(706 - g.h)}`} />)}</g>
  </>);
}

export function Mela({ id }: { id: string }) {
  const R = 226, tub = ["var(--f1)", "var(--f2)", "var(--f3)"];
  const flags = (x1: number, y1: number, x2: number, y2: number, n: number, k: string) => { const at = (t: number) => ({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * 46 }); return <g key={k}><path d={`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 92} ${x2} ${y2}`} stroke="var(--hi)" strokeOpacity=".5" strokeWidth="2.5" fill="none" />{Array.from({ length: n }, (_, i) => { const p = at((i + 0.5) / n); return <g key={i} transform={`translate(${f(p.x)} ${f(p.y)})`}><path className="sway" style={sway(9, 2.2 + (i % 3) * 0.4, -i * 0.3, "0 0")} d="M-12 0h24L0 27z" fill={tub[i % 3]} /></g>; })}</g>; };
  const tent = (x: number, w: number, h: number, a: string, k: number) => <g key={k} transform={`translate(${x} 606)`}><path d={`M0 ${-h - 74}L${w * 0.62} ${-h}H${-w * 0.62}z`} fill={a} /><path d={`M0 ${-h - 74}L${w * 0.2} ${-h}H${-w * 0.2}z`} fill="#fff" /><path d={`M${-w * 0.5} ${-h}h${w}V0h${-w}z`} fill="#fff" />{[-0.5, -0.1, 0.3].map((q) => <path key={q} d={`M${w * q} ${-h}h${w * 0.2}V0h${-w * 0.2}z`} fill={a} />)}<path d={`M${-w * 0.62} ${-h}q${w * 0.155} 30 ${w * 0.31} 0q${w * 0.155} 30 ${w * 0.31} 0q${w * 0.155} 30 ${w * 0.31} 0q${w * 0.155} 30 ${w * 0.31} 0z`} fill="var(--f2)" /><path className="sway" style={sway(12, 1.8, 0, `0 ${-h - 74}px`)} d={`M0 ${-h - 74}v-34l30 10-30 10`} fill={a} stroke="var(--hi)" strokeWidth="2" /></g>;
  const person = (x: number, s: number, c: string, k: number) => <g key={k} transform={`translate(${x} 640) scale(${s})`}><path d="M-13 0c0-34 4-46 13-46s13 12 13 46z" fill={c} /><circle cy="-58" r="12" fill="#7a4a2d" /><path d="M-12-61a12 12 0 0 1 24 0z" fill="#1d1410" /></g>;
  const spot = rnd(9), stars = Array.from({ length: 26 }, (_, i) => ({ i, x: spot() * 1200, y: spot() * 260, r: 1.4 + spot() * 2 }));
  return (<>
    <Sky id={id} x={612} y={196} r={58} />
    <g fill="var(--orb)" style={{ opacity: "var(--night)" }}>{stars.map((s) => <circle key={s.i} className="twinkle" style={delay(-s.i * 0.37)} cx={f(s.x)} cy={f(s.y)} r={f(s.r)} />)}</g>
    <path d="M-20 520c90-40 150-20 240-44s160 4 250-8 170-34 270-10 190 26 270 0 130-10 190 12v90H-20z" fill="var(--far)" />
    <rect x="-20" y="556" width="1240" height="160" fill="var(--mid)" /><path d="M-20 606c200-24 400-24 620-8s420 6 620-10v120H-20z" fill="var(--ground)" />
    <g stroke="var(--hi)" strokeLinecap="round" fill="none"><path d="M940 300L838 612M940 300l102 312" strokeWidth="15" /><path d="M872 510h136M854 566h172" strokeWidth="8" /></g>
    <g transform="translate(940 300)"><g className="spin" style={{ animationDuration: "54s" }}>
      <g fill="none" stroke="var(--f1)"><circle r={R} strokeWidth="9" /><circle r={R - 30} strokeWidth="4" stroke="var(--f3)" /><circle r="92" strokeWidth="4" stroke="var(--f2)" /></g>
      <path d={ring(12, R).map((p) => `M0 0L${p.x} ${p.y}`).join("")} stroke="var(--hi)" strokeOpacity=".75" strokeWidth="3.5" /><path d={ring(24, 0).map((p) => { const [a, b] = [p.i * 15, p.i * 15 + 15].map((d, k) => { const t = ((d - 90) * Math.PI) / 180, q = (p.i + k) % 2 ? R - 4 : R - 30; return `${f(Math.cos(t) * q)} ${f(Math.sin(t) * q)}`; }); return `M${a}L${b}`; }).join("")} stroke="var(--f3)" strokeWidth="3" />
      {ring(36, R).map((p) => <circle key={p.i} className="twinkle" style={delay(-(p.i % 6) * 0.35, { animationDuration: "2.1s" })} cx={p.x} cy={p.y} r="6" fill="var(--orb)" />)}<circle r="30" fill="var(--f2)" /><circle r="17" fill="var(--f1)" />
      {ring(12, R, 15).map((p) => <g key={p.i} transform={`translate(${p.x} ${p.y})`}><g className="spin back" style={{ animationDuration: "54s" }}><path d="M0 0v20M-25 32c0-18 50-18 50 0" stroke="var(--hi)" strokeWidth="4" fill="none" /><path d="M-29 30h58c0 26-10 36-29 36s-29-10-29-36z" fill={tub[p.i % 3]} /><path d="M-29 30h58v8h-58z" fill="#fff" />{p.i % 2 === 0 && <><circle cx="-9" cy="22" r="7" fill="#7a4a2d" /><circle cx="10" cy="24" r="6" fill="#8c5a38" /></>}</g></g>)}
    </g></g>
    {flags(566, 120, 742, 196, 6, "a")}{flags(1128, 170, 1240, 90, 4, "b")}
    {tent(676, 128, 74, "var(--f1)", 1)}{tent(1140, 150, 84, "var(--f3)", 2)}
    <g transform="translate(790 640)"><g transform="translate(0 -640)">{person(0, 0.86, "var(--f3)", 9)}</g><g className="bob">{[[-34, -178, 0], [2, -204, 1], [36, -176, 2], [-16, -146, 1], [20, -140, 0]].map(([x, y, c], i) => <g key={i}><path d={`M14-32Q${x * 0.4 + 8} ${y * 0.5} ${x} ${y + 22}`} stroke="var(--hi)" strokeOpacity=".6" strokeWidth="1.8" fill="none" /><ellipse className="sway" style={sway(4, 3 + i * 0.3, -i, "0 0")} cx={x} cy={y} rx="20" ry="24" fill={tub[c]} /><ellipse cx={x - 7} cy={y - 8} rx="4" ry="6" fill="#fff" opacity=".6" /></g>)}</g></g>
    {person(722, 0.62, "var(--f2)", 1)}{person(1022, 0.95, "var(--f1)", 2)}{person(1056, 0.6, "var(--f2)", 3)}{person(1090, 0.9, "#fff", 4)}
  </>);
}

const Dancer = ({ s = 1 }: { s?: number }) => <g transform={`scale(${s})`} fill="var(--f1)" stroke="var(--f1)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><circle cy="-47" r="5.5" stroke="none" /><path d="M-10-38h20L0-22zM-9-6h18L0-22z" strokeWidth="1" /><path d="M-10-38l-13 12M10-38l13 12M-5-6l-5 16h-5M5-6l5 16h5" fill="none" /></g>;
export function Warli({ id }: { id: string }) {
  const coil = Array.from({ length: 46 }, (_, i) => { const a = i * 0.34 + i * i * -0.0021, q = 86 + i * 4.3; return { i, x: Math.cos(a) * q, y: Math.sin(a) * q, a: (a * 180) / Math.PI + 90, s: 0.72 + i * 0.008 }; });
  const tree = (x: number, y: number, h: number, k: number) => <g key={k} transform={`translate(${x} ${y})`}><g className="sway" style={sway(2.4, 6 + k, -k, "0 0")} stroke="var(--f1)" strokeLinecap="round" fill="none"><path d={`M0 0V${-h}`} strokeWidth="5" />{Array.from({ length: 9 }, (_, i) => { const at = -h * (0.3 + i * 0.08), w = 46 - i * 3.6; return <g key={i} strokeWidth="2.8"><path d={`M0 ${at}l${w} ${-w * 0.8}M0 ${at}l${-w} ${-w * 0.8}`} />{[0.35, 0.6, 0.85].map((q) => <path key={q} d={`M${w * q} ${at - w * 0.8 * q}l12 2M${w * q} ${at - w * 0.8 * q}l0-13M${-w * q} ${at - w * 0.8 * q}l-12 2M${-w * q} ${at - w * 0.8 * q}l0-13`} strokeWidth="2" />)}</g>; })}</g></g>;
  const hut = (x: number, y: number, s: number, k: number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`} stroke="var(--f1)" strokeWidth="4" fill="none" strokeLinejoin="round"><path d="M-62 0v-62h124V0zM-80-58L0-124 80-58z" /><path d="M-66-66L-6-116M-46-66L10-114M-26-66L26-104M-6-66L42-90M14-66l44-10M66-66L6-116" strokeWidth="2.2" /><path d="M-16 0v-40h32V0M-62-20h46M-62-41h46M16-20h46M16-41h46" strokeWidth="2.6" /></g>;
  const zig = (y: number, d: number) => <g><path d={`M-20 ${y}${Array.from({ length: 41 }, (_, i) => `l15 ${i % 2 ? 22 * d : -22 * d}l15 ${i % 2 ? -22 * d : 22 * d}`).join("")}`} stroke="var(--f1)" strokeWidth="3" fill="none" strokeLinejoin="round" /><path d={`M-20 ${y + 32 * d}H1220M-20 ${y + 40 * d}H1220`} stroke="var(--f1)" strokeWidth="2.6" /></g>;
  const pots = (x: number, k: number) => <g key={k} transform={`translate(${x} 0)`}><g className="hop" style={delay(-k * 0.3)}><Dancer s={1.05} /><g fill="none" stroke="var(--f1)" strokeWidth="2.6"><circle cx="0" cy="-62" r="8" /><circle cx="0" cy="-75" r="6" /></g></g></g>;
  return (<>
    <defs><linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".6" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs>
    <rect x="-20" width="1240" height="700" fill={`url(#${id}k)`} />
    <g stroke="#000" strokeOpacity=".07" strokeWidth="3" fill="none"><path d="M-20 120q300-30 620 4t620-10M-20 300q320 26 640-6t600 14M-20 480q280-22 600 8t640-12" /></g>
    <g transform="translate(1122 112)"><g className="spin" style={{ animationDuration: "40s" }}>{ring(24, 0).map((p) => <path key={p.i} d="M0-50V-74" transform={`rotate(${p.a})`} stroke="var(--f2)" strokeWidth="5" strokeLinecap="round" />)}</g><circle r="40" fill="none" stroke="var(--f2)" strokeWidth="5" /><circle r="25" fill="none" stroke="var(--f2)" strokeWidth="3.5" /><circle r="9" fill="var(--f2)" /></g>
    <g className="fly" stroke="var(--f1)" strokeWidth="3" fill="none" strokeLinecap="round"><path d="M640 96l12 10 12-10M690 70l10 9 10-9M734 108l9 8 9-8M610 140l9 8 9-8" /></g>
    {hut(628, 618, 0.86, 1)}{hut(1190, 618, 0.8, 2)}{tree(526, 618, 112, 1)}{tree(1098, 618, 104, 2)}
    <g transform="translate(905 312) scale(.84)"><g className="spin back" style={{ animationDuration: "110s" }}>{coil.map((c) => <g key={c.i} transform={`translate(${f(c.x)} ${f(c.y)}) rotate(${f(c.a)})`}><g className="hop" style={delay(-(c.i % 6) * 0.2)}><Dancer s={c.s} /></g></g>)}</g>
      <g className="sway" style={sway(4, 2.4, 0, "0 40px")}><g transform="translate(-12 30)"><Dancer s={1.45} /></g><path d="M-3-37L20-16" stroke="var(--f2)" strokeWidth="4.5" strokeLinecap="round" /><path d="M20-6C36 4 44 18 48 44L80 24C64 8 48-8 30-18z" fill="var(--f2)" /><circle cx="22" cy="-14" r="10" fill="var(--f2)" /><path d="M46 47L83 24" stroke="var(--f1)" strokeWidth="4" strokeLinecap="round" /><path d="M34 6l12-9M42 18l16-11" stroke="var(--sky2)" strokeWidth="2.5" /></g></g>
    <rect x="-20" y="634" width="1240" height="80" fill="var(--ground2)" opacity=".5" />{zig(656, 1)}
    <g transform="translate(0 616)">{[706, 742, 1040, 1072].map((x, i) => pots(x, i))}</g>
  </>);
}

export function Diya({ id }: { id: string }) {
  const flame = (k: number) => <><circle className="glow" cx="0" cy="-26" r="54" fill={`url(#${id}h)`} style={delay(-k * 0.7)} /><path className="flick" style={delay(-k * 0.23)} d="M0-6C-13-14-9-32 0-50 9-32 13-14 0-6z" fill="var(--f1)" /><path className="flick" style={delay(-k * 0.23)} d="M0-7C-6-13-4-22 0-32 4-22 6-13 0-7z" fill="#fffbe0" /></>;
  const bowl = <><ellipse cx="0" cy="13" rx="58" ry="13" fill="#2f6b47" /><path d="M-58 12c14-10 26-6 34-2M58 12c-14-10-26-6-34-2" stroke="#4f9a68" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M-37-6h74C35 14 20 20 0 20S-35 14-37-6z" fill="var(--f3)" /><ellipse cx="0" cy="-6" rx="37" ry="9" fill="#7c3517" /><path d="M-37-6c20 8 54 8 74 0" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" />{[-46, -36, 38, 48].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 6 : 10} r="8" fill={i % 2 ? "var(--f2)" : "var(--f1)"} />)}</>;
  const lamps: [number, number, number][] = [[604, 440, 0.24], [724, 448, 0.28], [850, 436, 0.22], [1010, 446, 0.27], [1150, 438, 0.24], [668, 486, 0.42], [1078, 492, 0.46], [796, 508, 0.5], [588, 556, 0.68], [1158, 572, 0.76], [742, 610, 0.9], [500, 640, 0.7], [180, 660, 0.5]];
  const win = (x: number, y: number) => <path key={`${x}${y}`} d={`M${x} ${y}v-13a7 7 0 0 1 14 0v13z`} fill="var(--f1)" opacity=".85" />;
  const spot = rnd(17), stars = Array.from({ length: 30 }, (_, i) => ({ i, x: spot() * 1200, y: spot() * 230, r: 1.2 + spot() * 1.7 }));
  return (<>
    <Sky id={id} x={1086} y={130} r={48} />
    <defs><radialGradient id={`${id}h`}><stop offset="0" stopColor="var(--f1)" stopOpacity=".6" /><stop offset="1" stopColor="var(--f1)" stopOpacity="0" /></radialGradient><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ground)" /><stop offset="1" stopColor="var(--ground2)" /></linearGradient></defs>
    <g fill="var(--orb)" style={{ opacity: "var(--night)" }}>{stars.map((s) => <circle key={s.i} className="twinkle" style={delay(-s.i * 0.41)} cx={f(s.x)} cy={f(s.y)} r={f(s.r)} />)}</g>
    {[[640, 330, 0.62], [806, 250, 0.9], [980, 310, 0.7], [1130, 260, 0.54], [894, 140, 0.44], [700, 150, 0.36]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y})`}><g className="rise" style={delay(-i * 5.5, { animationDuration: `${26 + i * 3}s` })}><g transform={`scale(${s})`}><circle className="glow" cy="6" r="66" fill={`url(#${id}h)`} /><path d="M-22-34c-12 22-9 48 2 66h40c11-18 14-44 2-66-6-10-38-10-44 0z" fill="var(--f2)" /><path d="M-12-32c-6 22-5 46 1 64h22c6-18 7-42 1-64z" fill="var(--f1)" /></g></g></g>)}
    <path d="M-20 420V352h70v-30h50v-34l26-22 26 22v34h60v24h90v-58h32v-34l22-30 22 30v34h36v52h110v-26h60v-40l28-26 28 26v40h70v34h120v-66h30v-26l24-28 24 28v26h36v48h90v-28h60v-36l26-22 26 22v36h80v90z" fill="var(--far)" />
    <path d="M-20 424v-34h1240v34zM-20 390h1240" fill="var(--mid)" /><g>{[70, 130, 262, 300, 420, 486, 560, 640, 668, 806, 846, 902, 996, 1056, 1120, 1180].map((x, i) => win(x, i % 3 ? 380 : 352))}</g>
    <rect x="-20" y="418" width="1240" height="292" fill={`url(#${id}w)`} />
    <g stroke="var(--f1)" strokeLinecap="round" opacity=".4">{[[620, 434, 60, 3], [760, 462, 90, 3], [940, 452, 120, 4], [1100, 470, 80, 3], [880, 500, 150, 4], [640, 530, 100, 4], [1040, 540, 130, 4], [300, 470, 110, 3], [150, 540, 90, 4], [420, 580, 140, 4]].map(([x, y, w, s], i) => <path key={i} className="glint" style={delay(-i * 0.7)} d={`M${x - w / 2} ${y}h${w}`} strokeWidth={s} />)}</g>
    <g className="drift slow"><g transform="translate(700 462) scale(.8)"><path d="M-70 0c20 22 120 22 140 0l12-10c-40 8-124 8-164 0z" fill="var(--hi)" opacity=".85" /><path d="M-6 0c0-22 4-30 10-30s10 8 10 30z" fill="var(--hi)" opacity=".85" /><circle cx="4" cy="-38" r="8" fill="var(--hi)" opacity=".85" /><path d="M12-20L46 26" stroke="var(--hi)" strokeOpacity=".85" strokeWidth="4" strokeLinecap="round" /></g></g>
    {lamps.map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y})`}><g className="float" style={delay(-i * 2.1, { animationDuration: `${13 + (i % 5) * 2}s` })}><path className="glint" d={`M${f(-26 * s)} ${f(34 * s)}h${f(52 * s)}M${f(-16 * s)} ${f(50 * s)}h${f(32 * s)}M${f(-9 * s)} ${f(66 * s)}h${f(18 * s)}`} stroke="var(--f1)" strokeOpacity=".6" strokeWidth={f(7 * s)} strokeLinecap="round" /><g className="bob" style={delay(-i)}><g transform={`scale(${s})`}>{bowl}{flame(i)}</g></g></g></g>)}
    <g className="bob" style={{ animationDuration: "5s" }}><path className="glint" d="M886 664h92M900 682h64" stroke="var(--f1)" strokeOpacity=".55" strokeWidth="8" strokeLinecap="round" /><g transform="translate(932 616) scale(1.75)">{bowl}{flame(20)}</g></g>
  </>);
}

export function Barsaat({ id }: { id: string }) {
  const r = rnd(5), drops = (n: number, len: number) => Array.from({ length: n }, () => { const x = r() * 1260 - 30, y = r() * 700; return `M${f(x)} ${f(y)}l${f(-len * 0.16)} ${len}M${f(x)} ${f(y - 700)}l${f(-len * 0.16)} ${len}`; }).join("");
  const walker = (x: number, y: number, s: number, um: string, coat: string, sec: number, k: number, back = false) => (
    <g key={k} transform={`translate(0 ${y})`}><g className={`cross ${back ? "back" : ""}`} transform={`translate(${x} 0)`} style={{ animationDuration: `${sec}s`, animationDelay: `${f(-((back ? 1300 - x : x + 160) / 1480) * sec)}s` }}><g transform={`scale(${back ? -s : s} ${s})`}>
      <g stroke={coat} strokeWidth="9" strokeLinecap="round"><path className="sway" style={sway(17, 0.55, 0, "0 -34px")} d="M0-34V0" /><path className="sway" style={sway(17, 0.55, -0.55, "0 -34px")} d="M0-34V0" /></g><path d="M-15-30c0-34 4-48 15-48s15 14 15 48z" fill={coat} /><circle cy="-90" r="12" fill="#7a4a2d" />
      <g className="bob" style={{ animationDuration: ".55s" }}><path d="M6-60V-144" stroke="var(--hi)" strokeWidth="4" /><path d="M-60-110C-54-160 66-160 72-110c-12-9-24-9-33 0-11-9-22-9-33 0-11-9-22-9-33 0-9-9-21-9-33 0z" fill={um} /><path d="M6-146C-12-140-26-126-27-110M6-146c18 6 32 20 33 36" stroke="#fff" strokeOpacity=".55" strokeWidth="3" fill="none" /></g></g></g></g>);
  return (<>
    <Sky id={id} x={650} y={150} r={0} /><defs><radialGradient id={`${id}h`}><stop offset="0" stopColor="var(--f1)" stopOpacity=".9" /><stop offset="1" stopColor="var(--f1)" stopOpacity="0" /></radialGradient></defs>
    <g className="cloud" fill="var(--far)"><path d="M-40 120h330a50 50 0 0 0-30-92 90 90 0 0 0-170-20 70 70 0 0 0-130 112z" opacity=".7" /><path d="M640 104h420a52 52 0 0 0-30-94 100 100 0 0 0-190-20 78 78 0 0 0-200 114z" opacity=".55" /></g>
    <path d="M-20 520V330h90v-50h110v80h80v-120h100v90h70v-40h120v60h60v-120h90v70h80v-50h60v300z" fill="var(--far)" /><g fill="var(--orb)" opacity=".5">{[[100, 320], [140, 320], [100, 370], [290, 280], [330, 280], [290, 330], [470, 330], [510, 330], [650, 270], [690, 270], [650, 320]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="18" height="24" rx="2" />)}</g>
    <rect x="-20" y="508" width="1240" height="50" fill="var(--mid)" /><rect x="-20" y="548" width="1240" height="164" fill="var(--ground)" />
    <g transform="translate(724 552)"><path d="M0 0C-6-90 6-170 26-246" stroke="var(--ground2)" strokeWidth="15" fill="none" strokeLinecap="round" />{[-86, -54, -20, 18, 54, 90, 126].map((a, i) => <g key={a} transform={`translate(26 -246) rotate(${a})`}><path className="sway" style={sway(6, 2.6 + (i % 3) * 0.4, -i * 0.4, "0 0")} d="M0 0C-26-50-18-110 14-150 22-104 20-50 0 0z" fill={i % 2 ? "#2f7a5a" : "#256349"} /></g>)}</g>
    <g transform="translate(1040 552)"><rect x="-172" y="-298" width="344" height="298" fill="#e9dcc3" /><rect x="-172" y="-298" width="344" height="20" fill="var(--ground2)" /><rect x="-150" y="-262" width="300" height="56" rx="4" fill="var(--f1)" /><path d="M-120-234h150M50-234h64" stroke="var(--hi)" strokeWidth="11" strokeLinecap="round" opacity=".75" /><rect x="-140" y="-150" width="280" height="150" fill="var(--orb)" /><ellipse className="glow" cx="0" cy="-80" rx="138" ry="74" fill={`url(#${id}h)`} /><path d="M-140-150v150M-48-150v150M48-150v150M140-150v150M-140-70h92M48-70h92" stroke="var(--ground2)" strokeWidth="9" fill="none" /><g transform="translate(0 16)"><path d="M0-84C-24-100-32-112-32-124c0-10 8-16 16-16 7 0 12 4 16 11 4-7 9-11 16-11 8 0 16 6 16 16 0 12-8 24-32 40z" fill="var(--f2)" /><path d="M-27-116h14l6-10 8 20 6-10h20" stroke="#fff" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" /></g>
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-190 + i * 38}-196h38l4 46a21 17 0 0 1-42 0z`} fill={i % 2 ? "#fff" : "var(--f2)"} />)}{Array.from({ length: 10 }, (_, i) => <circle key={i} className="drip" style={delay(-i * 0.37)} cx={-171 + i * 38} cy="-132" r="4" fill="#fff" />)}</g>
    <path d="M-20 552h1240v9H-20z" fill="#fff" opacity=".25" /><g opacity=".22"><path d="M900 566h280l30 130H860z" fill="var(--f1)" /></g>
    <g><g transform="translate(0 640)"><g className="cross" transform="translate(300 0)" style={{ animationDuration: "17s", animationDelay: "-5.4s" }}><g className="bob" style={{ animationDuration: ".5s" }}><path d="M-74-4v-54c0-34 18-46 50-46h38c24 0 34 18 46 48l14 10v42z" fill="#22303a" /><path d="M-70-62c0-30 18-42 46-42h38c20 0 30 14 40 42z" fill="var(--f1)" /><path d="M-54-60h44v-30h-18c-16 0-26 8-26 30zM0-60h44c-6-18-14-30-28-30H0z" fill="#cfe4ea" /><path d="M-74-34h148v14H-74z" fill="#2f8f5a" /></g><circle cx="-44" cy="0" r="17" fill="#10181d" /><circle cx="50" cy="0" r="17" fill="#10181d" /><circle cx="-44" cy="0" r="7" fill="#9fb0b8" /><circle cx="50" cy="0" r="7" fill="#9fb0b8" /><path d="M-66 10c-20-4-34-14-46-28M-64 14c-24 2-40-2-56-10" stroke="#fff" strokeOpacity=".75" strokeWidth="5" fill="none" strokeLinecap="round" /></g></g></g>
    {walker(660, 600, 0.82, "var(--f3)", "#2b3b52", 46, 1)}{walker(860, 616, 0.96, "var(--f2)", "#3b2b3a", 58, 2, true)}{walker(1130, 660, 1.2, "var(--f1)", "#20424a", 40, 3)}{walker(1186, 664, 0.84, "#fff", "var(--f2)", 40, 4)}{walker(420, 650, 1.08, "var(--f1)", "#4a2f3b", 52, 5, true)}
    <g fill="none" stroke="#fff" strokeWidth="2.6">{Array.from({ length: 22 }, (_, i) => { const x = f(20 + ((i * 317) % 1180)), y = f(574 + ((i * 53) % 120)); return <g key={i} transform={`translate(${x} ${y})`}><ellipse className="ripple" style={delay(-i * 0.29)} rx="26" ry="7" opacity=".5" /></g>; })}</g>
    <g className="rain"><path d={drops(84, 30)} stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" strokeLinecap="round" /></g><g className="rain fast"><path d={drops(46, 52)} stroke="#fff" strokeOpacity=".34" strokeWidth="3.4" strokeLinecap="round" /></g>
  </>);
}
