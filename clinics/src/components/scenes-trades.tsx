import type { CSSProperties, ReactNode } from "react";
import { f, rnd, Sky, sway } from "./scene-kit";

// Twelve places for the other kinds of business, on the same 1200 by 700 sheet with the main subject around x 930.
// Each has one large movement of its own: bulbs that run round a mirror, mehendi that draws itself, chalk that writes, steam that rises.
const wait = (s: number, more: CSSProperties = {}): CSSProperties => ({ animationDelay: `${f(s)}s`, ...more });
const many = <T,>(n: number, g: (i: number) => T) => Array.from({ length: n }, (_, i) => g(i));
const at = (r: number, deg: number) => { const t = ((deg - 90) * Math.PI) / 180; return [f(Math.cos(t) * r), f(Math.sin(t) * r)] as const; };
const Wall = ({ id }: { id: string }) => (<><defs><linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".55" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs><rect x="-20" width="1240" height="710" fill={`url(#${id}k)`} /></>);
const Steam = ({ x, y, d = 0, s = 1 }: { x: number; y: number; d?: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className="steam" style={wait(-d, { transformOrigin: "0 0" })}><path d="M0 0c-14-18 14-28 0-48s12-26 2-44" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".8" /></g></g>;
const Plant = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-30 0h60l-8 62h-44z" fill="#b5532c" /><path d="M-34-8h68v14h-68z" fill="#93401e" /><g className="sway" style={sway(3, 6, 0, "0 0")}>{[-56, -30, -8, 16, 40, 62].map((a, i) => <path key={a} d={`M0 0C-14-40-12-${90 + (i % 3) * 14} 0-${128 + (i % 3) * 16}C14-${90 + (i % 3) * 14} 14-40 0 0z`} transform={`rotate(${a})`} fill={i % 2 ? "#2f7d5a" : "#4a9a6c"} />)}</g></g>;

function Aaina({ id }: { id: string }) {
  const mirror = (x: number, y: number, r: number, n: number, k: number) => (<g key={k} transform={`translate(${x} ${y})`}>
    <circle r={r + 30} fill="var(--mid)" /><circle r={r + 30} fill="none" stroke="var(--f2)" strokeWidth="5" />
    {many(n, (i) => { const [bx, by] = at(r + 15, (i / n) * 360); return <g key={i} className="bulb" style={wait((i / n) * 4.8 - 4.8)}><circle cx={bx} cy={by} r={r * 0.115} fill="var(--orb)" opacity=".4" /><circle cx={bx} cy={by} r={r * 0.062} fill="var(--orb)" /></g>; })}
    <clipPath id={`${id}c${k}`}><circle r={r} /></clipPath><circle r={r} fill="var(--sky3)" />
    <g clipPath={`url(#${id}c${k})`}><path d={`M${-r} ${r * 0.52}h${2 * r}V${r}H${-r}z`} fill="var(--far)" /><rect x={-r} y={r * 0.5} width={2 * r} height="7" fill="var(--f3)" opacity=".5" />
      {k === 1 && <g><path d="M-74 170c0-62 26-86 74-86s74 24 74 86z" fill="var(--f1)" /><path d="M-19 58h38v36c0 14-38 14-38 0z" fill="#c08457" /><ellipse cx="0" cy="26" rx="43" ry="51" fill="#d29a6c" /><path d="M-54 58C-70-6-52-52 0-52s70 46 54 110c-8 30-26 34-22 4 6-44 2-62-8-76-22 16-52 18-66 14-6 22-4 40 0 62 2 26-6 20-12-4z" fill="#2a1716" /><path className="sway" style={sway(3, 4, 0, "40px 0")} d="M46 30c22 40 14 86-6 104-6-30 4-60 6-104z" fill="#2a1716" /><path d="M-22 26q6 5 12 0M10 26q6 5 12 0" stroke="#3b1f16" strokeWidth="3.4" fill="none" strokeLinecap="round" /><path d="M-11 52q11 9 22 0" stroke="var(--f1)" strokeWidth="5.5" fill="none" strokeLinecap="round" /><circle cx="-45" cy="48" r="5" fill="var(--f2)" /></g>}
      <g className="sheen"><path d={`M-40 ${-r * 1.2}h54L${-r * 0.55} ${r * 1.2}h-54z`} fill="#fff" opacity=".42" /><path d={`M30 ${-r * 1.2}h18L${-r * 0.55 + 52} ${r * 1.2}h-18z`} fill="#fff" opacity=".32" /></g></g></g>);
  const bottle = (x: number, h: number, w: number, c: string, i: number) => <g key={i} transform={`translate(${x} 536)`}><rect x={-w / 2} y={-h} width={w} height={h} rx="7" fill={c} /><rect x={-w / 6} y={-h - 15} width={w / 3} height="17" rx="3" fill="var(--hi)" /><rect x={-w / 2} y={-h * 0.62} width={w} height={h * 0.3} fill="#fff" opacity=".55" /></g>;
  return (<>
    <Wall id={id} />
    <g stroke="var(--far)" strokeWidth="2.5" fill="none" opacity=".75">{many(8, (r) => many(16, (c) => <path key={`${r}${c}`} d={`M${c * 80 + (r % 2) * 40 - 40} ${r * 66}a40 40 0 0 0 80 0`} />))}</g>
    <path d="M-20 592h1240v120H-20z" fill="var(--ground)" /><g fill="var(--ground2)" opacity=".45">{many(16, (i) => <path key={i} d={`M${i * 84 - 40} 592h42l${(i - 8) * 9} 120h-60z`} />)}</g>
    {mirror(646, 330, 92, 16, 2)}{mirror(930, 286, 168, 24, 1)}{mirror(1178, 330, 92, 16, 3)}
    <rect x="540" y="536" width="700" height="26" rx="6" fill="var(--mid)" /><rect x="556" y="562" width="670" height="42" fill="var(--mid)" opacity=".8" /><path d="M540 536h700v7H540z" fill="#fff" opacity=".25" />
    {bottle(592, 74, 30, "var(--f1)", 1)}{bottle(630, 54, 36, "var(--f2)", 2)}{bottle(668, 84, 26, "var(--f3)", 3)}{bottle(1112, 66, 34, "var(--f3)", 4)}{bottle(1152, 86, 26, "var(--f1)", 5)}{bottle(1190, 52, 36, "var(--f2)", 6)}
    <g transform="translate(724 536)"><path d="M-20 0v-44h40V0z" fill="var(--f3)" />{[-12, 0, 12].map((x, i) => <g key={x} transform={`rotate(${x * 0.8} 0 -40)`}><path d={`M${x} -40v-42`} stroke="var(--mid)" strokeWidth="6" /><path d={`M${x - 8}-82h16l-3-26h-10z`} fill={i % 2 ? "var(--f1)" : "#2a1716"} /></g>)}</g>
    {/* scissors, snipping */}
    <g transform="translate(540 168) rotate(24)"><g className="snipa"><path d="M0 0 11-122c1-9 9-7 9 1L8 6z" fill="#e9eef2" stroke="var(--f3)" strokeWidth="2.5" /><path d="M0 0-22 48" stroke="var(--f1)" strokeWidth="11" strokeLinecap="round" /><circle cx="-32" cy="68" r="21" fill="none" stroke="var(--f1)" strokeWidth="10" /></g><g className="snipb"><path d="M0 0-11-122c-1-9-9-7-9 1L-8 6z" fill="#fff" stroke="var(--f3)" strokeWidth="2.5" /><path d="M0 0 22 48" stroke="var(--f1)" strokeWidth="11" strokeLinecap="round" /><circle cx="32" cy="68" r="21" fill="none" stroke="var(--f1)" strokeWidth="10" /></g><circle r="7" fill="var(--f2)" /></g>
    {/* the chair, and the back of the person in it */}
    <g transform="translate(930 692)"><path d="M-78-70c0-58 30-78 78-78s78 20 78 78z" fill="var(--f1)" /><path d="M-15-178h30v40h-30z" fill="#c08457" /><path d="M-46-206c0-40 20-58 46-58s46 18 46 58c0 22 10 40 4 66-14 14-86 14-100 0-6-26 4-44 4-66z" fill="#2a1716" /><path d="M-14 0v-52h28V0z" fill="var(--hi)" opacity=".8" /><path d="M-84 0a84 16 0 0 1 168 0z" fill="var(--hi)" /><rect x="-96" y="-84" width="192" height="38" rx="19" fill="var(--f1)" /><path d="M-112-126h26v66h-26zM86-126h26v66H86z" fill="var(--hi)" opacity=".9" /><rect x="-122" y="-138" width="46" height="18" rx="9" fill="var(--f2)" /><rect x="76" y="-138" width="46" height="18" rx="9" fill="var(--f2)" /></g>
    <Plant x={500} y={602} s={0.9} />
  </>);
}

function Mehendi({ id }: { id: string }) {
  const r = rnd(31);
  const flower = (x: number, y: number, s: number, c: string, k: string | number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>{many(9, (i) => { const [a, b] = at(12, i * 40); return <circle key={i} cx={a} cy={b} r="8.5" fill={c} />; })}<circle r="11" fill={c} /><circle r="6.5" fill="#fff" opacity=".32" /></g>;
  const garland = (x: number, n: number, k: number) => <g key={k} className="sway" style={sway(1.6, 6 + (k % 3), -k * 1.3, `${x}px 0px`)}>{many(n, (i) => flower(x, 14 + i * 31, 1, i % 4 === 3 ? "var(--f3)" : "var(--f2)", i))}<path d={`M${x - 10} ${8 + n * 31}h20l-10 34z`} fill="var(--mid)" /></g>;
  const skin = "#d39a6b", dark = "#b97e50";
  const finger = (x: number, top: number, w: number, a: number, k: number) => (<g key={k} transform={`rotate(${a} ${x} 372)`}><rect x={x - w / 2} y={top} width={w} height={400 - top} rx={w / 2} fill={skin} /><path d={`M${x - w / 2 + 6} ${top + 16}a${w / 2 - 6} ${w / 2 - 6} 0 0 1 ${w - 12} 0v14h-${w - 12}z`} fill="var(--f1)" opacity=".92" />
    <g fill="none" stroke="var(--f1)" strokeWidth="4" strokeLinecap="round">{many(3, (i) => { const y = top + 48 + i * 27; return <path key={i} className="draw" pathLength={1} style={wait(1 + k * 0.25 + i * 0.2)} d={`M${x - w / 2 + 4} ${y}q${w / 4 - 2} -11 ${w / 2 - 4} 0t${w / 2 - 4} 0`} />; })}<path className="draw" pathLength={1} style={wait(1.9 + k * 0.2)} d={`M${x} ${top + 142}c-12-9-10-22 0-30 10 8 12 21 0 30v34`} /></g></g>);
  return (<>
    <Wall id={id} /><circle cx="930" cy="330" r="300" fill="var(--orb)" opacity=".5" /><circle className="glow" cx="930" cy="330" r="236" fill="var(--orb)" opacity=".6" />
    <g fill="none" stroke="var(--far)" strokeWidth="5" opacity=".7">{many(24, (i) => { const [a, b] = at(300, i * 15), [c, d] = at(346, i * 15 + 7.5), [e, g] = at(300, i * 15 + 15); return <path key={i} d={`M${930 + a} ${330 + b}Q${930 + c} ${330 + d} ${930 + e} ${330 + g}`} />; })}</g>
    <path d="M-20 640c160-40 300-14 460-30s260 26 420 6 220 2 380-14v110H-20z" fill="var(--mid)" /><path d="M-20 668c200-20 420 14 640-4s380 8 600-8v56H-20z" fill="var(--ground)" />
    {[440, 520, 604, 1144, 1200].map((x, i) => garland(x, [5, 8, 6, 9, 6][i], i))}
    <g transform="rotate(-3 930 640)">
      <path d="M856 470c-52-22-86-66-112-104-14-22-4-46 16-50 22-4 36 12 50 32 18 26 34 42 54 50z" fill={skin} /><path d="M748 338c-6-14 4-24 14-24 14 0 22 10 30 22l-22 16z" fill="var(--f1)" opacity=".9" />
      {finger(864, 168, 46, -5, 0)}{finger(916, 128, 48, -1, 1)}{finger(968, 146, 47, 3, 2)}{finger(1016, 206, 42, 9, 3)}
      <path d="M838 366h204c8 60 4 118-24 166-10 18-12 34-12 52v130H880V584c0-18-6-32-14-50-26-52-34-108-28-168z" fill={skin} /><path d="M1042 366c8 60 4 118-24 166-10 18-12 34-12 52v130h-26V580c10-70 40-130 34-214z" fill={dark} opacity=".35" />
      <g transform="translate(940 454)" fill="none" stroke="var(--f1)" strokeLinecap="round" strokeLinejoin="round">
        <circle className="pop" r="12" fill="var(--f1)" stroke="none" />{many(8, (i) => <path key={i} className="draw" pathLength={1} style={wait(0.3 + i * 0.09)} strokeWidth="4.5" d="M0-18C15-32 15-48 0-60-15-48-15-32 0-18z" transform={`rotate(${i * 45})`} />)}{many(8, (i) => { const [a, b] = at(40, i * 45); return <circle key={i} className="pop" style={wait(0.9 + i * 0.05, { transformOrigin: `${a}px ${b}px` })} cx={a} cy={b} r="4.4" fill="var(--f1)" stroke="none" />; })}
        {many(16, (i) => { const [a, b] = at(73, i * 22.5), [c, d] = at(88, i * 22.5 + 11.25), [e, g] = at(73, i * 22.5 + 22.5); return <path key={i} className="draw" pathLength={1} style={wait(1.2 + i * 0.04)} strokeWidth="4.5" d={`M${a} ${b}Q${c} ${d} ${e} ${g}`} />; })}{many(16, (i) => { const [a, b] = at(92, i * 22.5 + 11.25); return <circle key={i} className="pop" style={wait(1.7 + i * 0.04, { transformOrigin: `${a}px ${b}px` })} cx={a} cy={b} r="3.6" fill="var(--f1)" stroke="none" />; })}
        <path className="draw" pathLength={1} style={wait(2.1)} strokeWidth="4.5" d="M-58 116q14-14 29 0t29 0 29 0 29 0M-56 134h112" /></g>
      {[["var(--f3)", 604], ["var(--f2)", 622], ["var(--f3)", 640], ["#fff", 656], ["var(--f2)", 672]].map(([c, y], i) => <path key={i} d={`M876 ${y}q67 20 134 0`} fill="none" stroke={String(c)} strokeWidth="11" strokeLinecap="round" />)}
    </g>
    {/* petals coming down */}
    {many(9, (i) => <g key={i} transform={`translate(${560 + r() * 620} 210)`}><path className="sprinkle" style={wait(-i * 0.62)} d="M0 0c10-8 20-4 22 4-8 8-18 6-22-4z" fill={i % 2 ? "var(--f2)" : "var(--f3)"} /></g>)}
  </>);
}

function Phala({ id }: { id: string }) {
  const chalk = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const run = (d: number): { className: string; pathLength: number; strokeDasharray: number; style: CSSProperties } => ({ className: "chalkrun", pathLength: 1, strokeDasharray: 1, style: wait(-9 + d) });
  const wave = many(61, (i) => `${i ? "L" : "M"}${f(i * 5.2)} ${f(-Math.sin((i / 60) * Math.PI * 4) * 46)}`).join("");
  const child = (x: number, hair: string, shirt: string, hand: boolean, k: number) => (<g key={k} transform={`translate(${x} 640)`}>{hand && <g className="hop"><path d="M34 8C44-30 42-60 40-92" stroke="#b97e50" strokeWidth="17" strokeLinecap="round" fill="none" /><path d="M34 30C46-2 46-24 44-40" stroke={shirt} strokeWidth="25" strokeLinecap="round" fill="none" /></g>}<path d="M-46 74c0-58 14-78 46-78s46 20 46 78z" fill={shirt} /><path d="M-11-14h22v20h-22z" fill="#a76d42" /><circle cy="-38" r="33" fill={hair} />{k % 2 === 0 && <><path d="M-30-24c-22 14-20 40-12 56M30-24c22 14 20 40 12 56" stroke={hair} strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M-52 22l18 8-18 8zM52 22l-18 8 18 8z" fill="var(--f1)" /></>}</g>);
  return (<>
    <Wall id={id} />
    <g opacity=".14" stroke="#fff" strokeWidth="26" strokeLinecap="round">{[[120, 520, 300], [420, 90, 260], [700, 500, 210], [60, 60, 180]].map(([x, y, w], i) => <path key={i} d={`M${x} ${y}q${w / 2} -34 ${w} 0`} fill="none" />)}</g>
    <g {...chalk} stroke="var(--f1)" strokeWidth="5">
      {/* a wave, being drawn again and again */}
      <g transform="translate(690 150)"><path d="M-8 0h338M0-66V66" strokeWidth="3.5" opacity=".75" /><path d="M320-8l12 8-12 8M-7-58 0-70 7-58" strokeWidth="3.5" opacity=".75" /><path {...run(0.6)} d={wave} stroke="var(--f2)" strokeWidth="6.5" /></g>
      {/* the square on the longest side */}
      <g transform="translate(676 470)"><path className="draw" pathLength={1} style={wait(0.4)} d="M0 0h150V-100z" /><path className="draw" pathLength={1} style={wait(0.9)} d="M0 0v58h150V0M150 0h62v-100h-62" opacity=".8" /><path className="draw" pathLength={1} style={wait(1.5)} d="M0 0l-66-98L84-198l66 98z" stroke="var(--f3)" /><path d="M136 0v-14h14" /><g fill="var(--f1)" stroke="none" fontSize="30" fontFamily="var(--disp)" fontWeight="700"><text x="66" y="38">a²</text><text x="168" y="-40">b²</text><text x="26" y="-84" fill="var(--f3)">c²</text></g></g>
      {/* sun and planets */}
      <g transform="translate(1066 352)"><circle r="26" fill="var(--f2)" stroke="none" />{many(10, (i) => { const [a, b] = at(34, i * 36), [c, d] = at(44, i * 36); return <path key={i} d={`M${a} ${b}L${c} ${d}`} stroke="var(--f2)" />; })}{[70, 104, 138].map((r, i) => <g key={r}><circle r={r} strokeWidth="2.6" strokeDasharray="3 10" opacity=".8" /><g className={`turn ${i % 2 ? "back" : ""}`} style={{ animationDuration: `${[8, 14, 23][i]}s` }}><circle cx={r} r={[8, 13, 10][i]} fill={["var(--f1)", "var(--f3)", "var(--f2)"][i]} stroke="none" />{i === 1 && <ellipse cx={r} rx="22" ry="6" strokeWidth="3" />}</g></g>)}</g>
      <g fill="var(--f1)" stroke="none" fontFamily="var(--disp)" fontWeight="700"><text x="1092" y="130" fontSize="82">अ</text><text x="1024" y="118" fontSize="54" fill="var(--f3)">A</text><text x="890" y="292" fontSize="33" opacity=".9">a² + b² = c²</text></g>
    </g>
    <path d="M-20 556h1240v18H-20z" fill="var(--mid)" /><path d="M-20 556h1240v5H-20z" fill="#fff" opacity=".35" /><g><rect x="640" y="544" width="42" height="12" rx="4" fill="var(--f1)" /><rect x="694" y="546" width="32" height="10" rx="4" fill="var(--f2)" /><path d="M1128 530h70v26h-70z" fill="var(--mid)" /><path d="M1128 548h70v10h-70z" fill="#e9e4d6" /></g>
    <path d="M-20 574h1240v136H-20z" fill="var(--ground)" />
    {child(620, "#23150f", "#5f93c9", false, 1)}{child(780, "#2c1a12", "#e9ecf2", true, 2)}{child(940, "#1d1210", "#5f93c9", false, 3)}{child(1100, "#2a1813", "#e9ecf2", false, 4)}
    <path d="M540 690h680v30H540z" fill="var(--ground2)" />
  </>);
}

function Library({ id }: { id: string }) {
  const letters: [string, number, string][] = [["A", 0, "--f1"], ["अ", 1, "--f3"], ["é", 2, "--f2"], ["7", 3, "--f1"], ["♪", 4, "--f3"], ["ळ", 5, "--f2"]];
  const book = (y: number, w: number, h: number, x: number, c: string, i: number) => <g key={i}><rect x={x} y={y} width={w} height={h} rx="5" fill={c} /><rect x={x + 14} y={y + 5} width={w - 14} height={h - 10} fill="#fff8e8" /><rect x={x} y={y} width="26" height={h} rx="5" fill={c} /><path d={`M${x + 8} ${y + 7}v${h - 14}M${x + 17} ${y + 7}v${h - 14}`} stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" /></g>;
  return (<>
    <Wall id={id} />
    {/* the window */}
    <g transform="translate(884 262)"><path d="M-206 206V-70A206 206 0 0 1 206-70v276z" fill="var(--far)" /><clipPath id={`${id}w`}><path d="M-186 200V-70A186 186 0 0 1 186-70v270z" /></clipPath><g clipPath={`url(#${id}w)`}><rect x="-190" y="-260" width="380" height="470" fill="var(--sky3)" /><circle cx="84" cy="-96" r="56" fill="var(--orb)" /><g className="cloud" fill="#fff" opacity=".65"><path d="M-230-40h120a26 26 0 0 0-12-46 44 44 0 0 0-82-12 32 32 0 0 0-26 58z" /></g><path d="M-190 140c60-70 110-56 160-22s110-60 220-10v110h-380z" fill="#5c9a78" /><path d="M-190 176c80-40 160-6 220-20s100-20 160-6v66h-380z" fill="#3f7d5f" /></g><path d="M0-256v456M-186-30H186M-186 86H186" stroke="var(--far)" strokeWidth="13" /></g>
    <rect x="-20" y="520" width="1240" height="34" fill="var(--mid)" /><path d="M-20 520h1240v8H-20z" fill="#fff" opacity=".28" /><rect x="-20" y="554" width="1240" height="160" fill="var(--ground)" /><g fill="var(--ground2)" opacity=".6"><rect x="600" y="582" width="250" height="90" rx="6" /><rect x="884" y="582" width="250" height="90" rx="6" /></g><g fill="var(--f2)"><circle cx="725" cy="627" r="9" /><circle cx="1009" cy="627" r="9" /></g>
    {book(484, 214, 36, 1000, "var(--f1)", 1)}{book(452, 186, 32, 1014, "var(--f3)", 2)}{book(414, 200, 38, 1002, "var(--f2)", 3)}{book(386, 156, 28, 1024, "#2f7d5a", 4)}
    {/* the globe turns */}
    <g transform="translate(1096 306)"><path d="M-10 80h20v-16h-20zM-42 80h84v-10h-84z" fill="var(--mid)" /><path d="M-52 40A66 66 0 1 0 38-54" stroke="var(--f2)" strokeWidth="7" fill="none" /><clipPath id={`${id}g`}><circle r="54" /></clipPath><circle r="54" fill="var(--f3)" /><g clipPath={`url(#${id}g)`}><g className="sheen" style={{ animationDuration: "16s", animationTimingFunction: "linear" }} fill="#79c08f"><path d="M-40-34c22-14 44-4 40 14s-24 10-22 28 24 12 18 30-30 6-34-14-14-44-2-58zM60-30c24-10 50 0 44 18s-20 20-14 36-22 26-30 4-16-50 0-58zM-150-20c20-10 40 6 34 24s-26 30-34 14-12-32 0-38z" /></g></g><circle r="54" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="4" /></g>
    {/* an open book, turning its page */}
    <g transform="translate(790 520)"><path d="M-150 0c44-22 110-24 150-2 40-22 106-20 150 2v-14c-44-24-110-24-150-2-40-22-106-22-150 2z" fill="var(--f1)" /><path d="M-140-14C-96-38-36-38 0-14 36-38 96-38 140-14V-30C96-56 36-54 0-30-36-54-96-56-140-30z" fill="#fff8e8" /><g className="leaf" style={{ transformOrigin: "0 0" }}><path d="M0-16C36-40 92-42 136-20V-34C92-62 36-58 0-32z" fill="#fff" stroke="#d9cfb8" strokeWidth="2" /></g><path d="M-116-36c30-10 66-10 94 0M-112-46c28-8 60-8 86 0" stroke="#b7ab92" strokeWidth="3" fill="none" /></g>
    {letters.map(([t, i, c]) => <g key={i} transform={`translate(${712 + i * 32} ${430 - (i % 3) * 18})`}><text className="rise" style={wait(-i * 5, { animationDuration: "15s" })} fontSize={52 + (i % 3) * 12} fontWeight="700" fontFamily="var(--disp)" fill={`var(${c})`}>{t}</text></g>)}
    {/* lamp and pencils */}
    <g transform="translate(586 520)"><path d="M-50 0h100v-12h-100z" fill="var(--f3)" /><path d="M0-12 34-120-26-216" stroke="var(--f3)" strokeWidth="11" fill="none" strokeLinejoin="round" strokeLinecap="round" /><g transform="translate(-26 -216) rotate(28)"><path className="glow" d="M-46 34 -150 250H150L46 34z" fill="var(--orb)" opacity=".5" /><path d="M-20-16h40l34 54H-54z" fill="var(--f1)" /></g></g>
    <g transform="translate(1172 520)"><path d="M-26 0l-6-70h64L26 0z" fill="var(--f1)" />{[-14, 0, 14].map((x, i) => <g key={x} transform={`rotate(${x} 0 -40)`}><path d={`M${x - 5}-60h10v-62h-10z`} fill={["var(--f2)", "var(--f3)", "#2f7d5a"][i]} /><path d={`M${x - 5}-122l5-17 5 17z`} fill="#f2d2a4" /></g>)}</g>
  </>);
}

function Chai({ id }: { id: string }) {
  const glass = (x: number, y: number, s: number, k: number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-34-92h68L25 0h-50z" fill="#fff" opacity=".5" /><path d="M-31-68h62L24-4h-48z" fill="var(--f1)" /><ellipse cy="-68" rx="31" ry="7" fill="var(--f2)" /><path d="M-26-86-19-8" stroke="#fff" strokeWidth="5" opacity=".75" /><path d="M-29-44h58M-27-24h54" stroke="#fff" strokeOpacity=".35" strokeWidth="3" /></g>;
  const jar = (x: number, c: string, k: number) => <g key={k} transform={`translate(${x} 338)`}><rect x="-31" y="-84" width="62" height="84" rx="12" fill="#fff" opacity=".45" />{many(9, (i) => <circle key={i} cx={-18 + (i % 3) * 18} cy={-12 - Math.floor(i / 3) * 18} r="9.5" fill={c} />)}<rect x="-34" y="-98" width="68" height="18" rx="6" fill="var(--f1)" /></g>;
  const chair = (x: number, flip: number, k: number) => <g key={k} transform={`translate(${x} 654) scale(${flip} 1)`} fill="none" stroke="var(--mid)" strokeWidth="9" strokeLinecap="round"><path d="M-40 0l8-96M40 0l-6-96M-54-96H48" /><path d="M-50-96C-70-190-60-226-26-226S6-190-2-98M-42-100C-54-170-50-202-28-202S-14-170-14-100" /><ellipse cx="-2" cy="-98" rx="50" ry="10" fill="var(--f2)" stroke="none" /></g>;
  return (<>
    <Wall id={id} />
    <path d="M-20 366h1240v120H-20z" fill="var(--far)" /><g stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none">{many(21, (i) => <path key={i} d={`M${i * 60 - 20} 372h48v104h-48z`} />)}</g>
    {/* shelf of jars, clock, board */}
    <rect x="560" y="338" width="330" height="13" fill="var(--mid)" />{jar(612, "#c98a4b", 1)}{jar(692, "#f3d9a0", 2)}{jar(772, "#8a4a2a", 3)}{jar(850, "var(--f2)", 4)}
    <g transform="translate(726 150)"><circle r="66" fill="var(--mid)" /><circle r="54" fill="#fffaf0" />{many(12, (i) => { const [a, b] = at(45, i * 30); return <circle key={i} cx={a} cy={b} r="3.4" fill="var(--mid)" />; })}<path className="turn" d="M0 6V-38" stroke="var(--f3)" strokeWidth="5" strokeLinecap="round" /><path className="turn slow" d="M0 5v-26" stroke="var(--f1)" strokeWidth="7" strokeLinecap="round" /><circle r="5" fill="var(--f3)" /></g>
    <g transform="translate(1060 92)"><path d="M-104-92v26M104-92v26" stroke="var(--mid)" strokeWidth="5" /><rect x="-134" y="-66" width="268" height="214" rx="8" fill="var(--mid)" /><rect x="-122" y="-54" width="244" height="190" rx="4" fill="var(--f3)" /><g stroke="#fff" strokeLinecap="round" strokeWidth="6" opacity=".9">{many(6, (i) => <path key={i} d={`M-100 ${-24 + i * 27}h${[92, 70, 104, 82, 64, 96][i]}M${70 - (i % 2) * 6} ${-24 + i * 27}h30`} stroke={i === 0 ? "var(--f2)" : "#fff"} />)}</g></g>
    {/* the floor every old cafe has */}
    <path d="M-20 486h1240v230H-20z" fill="var(--ground)" /><g fill="var(--ground2)">{many(5, (r) => { const y = [486, 510, 542, 584, 640][r], y2 = [510, 542, 584, 640, 716][r]; return many(22, (c) => { if ((r + c) % 2) return null; const x = (i: number, yy: number) => f(700 + (i - 11) * (62 + (yy - 486) * 0.42)); return <path key={`${r}${c}`} d={`M${x(c, y)} ${y}H${x(c + 1, y)}L${x(c + 1, y2)} ${y2}H${x(c, y2)}z`} />; }); })}</g>
    {chair(664, -1, 1)}{chair(1172, 1, 2)}
    {/* marble table */}
    <g><path d="M908 700l12-170h20l12 170z" fill="var(--f3)" /><path d="M850 700q80-34 160 0z" fill="var(--f3)" /><ellipse cx="930" cy="532" rx="226" ry="38" fill="#cfd6d4" /><ellipse cx="930" cy="520" rx="226" ry="38" fill="#fdfdfb" /><path d="M770 512c60 14 90-10 150 6s110-8 170 4" stroke="#c9d0d2" strokeWidth="4" fill="none" /></g>
    {/* the kettle */}
    <g transform="translate(1026 508)"><g className="bob"><path d="M-62 0c-14-62 8-104 62-104S76-62 62 0z" fill="var(--f2)" /><path d="M-62 0c-6-26-6-48 2-66 40 12 82 12 122 0 8 18 8 40 0 66z" fill="#000" opacity=".1" /><path d="M-56-58c-34-2-40-44-62-46" stroke="var(--f2)" strokeWidth="19" fill="none" strokeLinecap="round" /><path d="M-40-100C-40-168 44-168 44-100" stroke="var(--f3)" strokeWidth="10" fill="none" /><ellipse cy="-104" rx="32" ry="10" fill="var(--f1)" /><circle cy="-119" r="9" fill="var(--f3)" /><path d="M-34-80c-10 20-12 40-8 62" stroke="#fff" strokeWidth="8" opacity=".55" fill="none" strokeLinecap="round" /></g><Steam x={-122} y={-116} d={1.4} s={0.8} /></g>
    {glass(812, 524, 1.02, 1)}{glass(890, 538, 1.12, 2)}<Steam x={812} y={418} /><Steam x={890} y={424} d={2.1} s={1.1} />
    <g transform="translate(964 552)"><ellipse rx="56" ry="13" fill="#fff" stroke="var(--f3)" strokeWidth="3" /><path d="M-36-4c0-24 20-32 34-32s36 8 36 32z" fill="#d99a4e" /><path d="M-20-24l10 6M4-30l8 8" stroke="#9c5f22" strokeWidth="4" strokeLinecap="round" /></g>
  </>);
}

function Bakery({ id }: { id: string }) {
  const r = rnd(12), col = ["var(--f1)", "var(--f3)", "var(--ground)", "#fff", "var(--f2)"];
  const drip = (w: number, n: number) => `M${-w} 0${many(n, (i) => { const s = (2 * w) / n; return `q${s * 0.08} ${20 + ((i * 7) % 3) * 9} ${s / 2} ${18 + ((i * 5) % 4) * 6}t${s / 2}-${18 + ((i * 5) % 4) * 6}`; }).join("")}V-16H${-w}z`;
  const tier = (y: number, w: number, h: number, c: string, i: string, n: number, k: number) => <g key={k} transform={`translate(0 ${y})`}><rect x={-w} y={-h} width={2 * w} height={h} rx="12" fill={c} /><rect x={w * 0.55} y={-h} width={w * 0.45} height={h} rx="12" fill="#000" opacity=".07" /><g transform={`translate(0 ${-h + 13})`}><path d={drip(w, n)} fill={i} /><rect x={-w} y="-22" width={2 * w} height="14" rx="7" fill={i} /></g></g>;
  const cup = (x: number, y: number, c: string, k: number) => <g key={k} transform={`translate(${x} ${y})`}><path d="M-34-44h68L25 0h-50z" fill="var(--f3)" /><path d="M-22-44l4 44M0-44V0M22-44l-4 44" stroke="#fff" strokeWidth="4" opacity=".6" /><path d="M-40-42c-8-20 10-28 18-28 0-20 44-20 44 0 10 0 26 8 18 28z" fill={c} /><circle cy="-88" r="9" fill="var(--f1)" /></g>;
  return (<>
    <Wall id={id} />
    <g fill="var(--far)" opacity=".45">{many(7, (i) => many(18, (c) => <circle key={`${i}${c}`} cx={c * 72 + (i % 2) * 36 - 10} cy={24 + i * 70} r="7" />))}</g>
    {/* scalloped shop edge */}
    <g>{many(16, (i) => <path key={i} d={`M${i * 78 - 20} -4h78v44a39 39 0 0 1-78 0z`} fill={i % 2 ? "var(--f1)" : "#fff"} />)}</g>
    {[706, 1130].map((x, i) => <g key={x} className="sway" style={sway(2.4, 5 + i, -i, `${x}px 40px`)}><path d={`M${x} 40v104`} stroke="var(--f2)" strokeWidth="4" /><path d={`M${x - 46} 196a46 52 0 0 1 92 0z`} fill="var(--ground2)" /><ellipse className="glow" cx={x} cy="200" rx="60" ry="22" fill="var(--orb)" opacity=".8" /></g>)}
    <path d="M-20 578h1240v24H-20z" fill="var(--mid)" /><path d="M-20 602h1240v110H-20z" fill="var(--ground)" /><g fill="var(--ground2)" opacity=".55">{many(17, (i) => <path key={i} d={`M${i * 76 - 20} 602h38v110h-38z`} />)}</g>
    {/* the cake */}
    <g transform="translate(930 578)"><path d="M-18 0h36v-44h-36z" fill="#fff" /><path d="M-78 0h156v-12H-78z" fill="#fff" /><ellipse cy="-48" rx="196" ry="20" fill="#fff" /><ellipse cy="-54" rx="196" ry="19" fill="#eef3f2" />
      {tier(-56, 158, 112, "#fff6ea", "var(--f1)", 9, 1)}{tier(-168, 116, 98, "var(--f3)", "var(--f2)", 7, 2)}{tier(-266, 74, 82, "#fff6ea", "var(--f1)", 5, 3)}
      <g fill="var(--f1)">{many(9, (i) => <circle key={i} cx={-140 + i * 35} cy="-62" r="10" />)}</g><g fill="#fff">{many(7, (i) => <circle key={i} cx={-102 + i * 34} cy="-172" r="9" />)}</g>
      {[-40, 0, 40].map((x, i) => <g key={x} transform={`translate(${x} ${-350 - (i === 1 ? 10 : 0)})`}><rect x="-6" y="-46" width="12" height="52" rx="3" fill={col[i === 1 ? 4 : 2]} /><path d="M-6-34l12-8M-6-18l12-8M-6-2l12-8" stroke="#fff" strokeWidth="4" /><g className="flick" style={wait(-i * 0.3, { transformOrigin: "0 -48px" })}><path d="M0-48c-11-10-7-22 0-34 7 12 11 24 0 34z" fill="var(--f3)" /><path d="M0-49c-5-5-3-11 0-17 3 6 5 12 0 17z" fill="#fff" /></g><circle className="glow" cy="-64" r="30" fill="var(--orb)" opacity=".5" /></g>)}
      <g>{[[-128, -128], [-70, -106], [10, -120], [92, -104], [132, -132], [-86, -226], [-20, -212], [60, -224], [-46, -306], [36, -300]].map(([x, y], i) => <rect key={i} x={x} y={y} width="17" height="6" rx="3" fill={col[(i + 1) % 5]} transform={`rotate(${i * 47} ${x} ${y})`} />)}</g></g>
    {cup(640, 578, "var(--f2)", 1)}{cup(722, 578, "#fff6ea", 2)}{cup(1172, 578, "var(--f1)", 3)}
    <g transform="translate(1108 578)">{many(3, (i) => <g key={i} transform={`translate(0 ${-i * 27})`}><rect x="-30" y="-24" width="60" height="10" rx="5" fill={col[i]} /><rect x="-27" y="-16" width="54" height="7" fill="#fff" /><rect x="-30" y="-11" width="60" height="10" rx="5" fill={col[i]} /></g>)}</g>
    {many(18, (i) => <g key={i} transform={`translate(${f(560 + r() * 640)} 160)`}><rect className="sprinkle" style={wait(-i * 0.31)} width="19" height="7" rx="3.5" fill={col[i % 5]} /></g>)}
  </>);
}

/** One person as thick rounded lines: head, body, arms, legs. */
const Body = ({ h, b, arm, leg, w = 21, c = "var(--f1)" }: { h: [number, number]; b: string; arm: string; leg: string; w?: number; c?: string }) => <g fill="none" stroke={c} strokeLinecap="round" strokeLinejoin="round"><path d={leg} strokeWidth={w * 0.92} /><path d={b} strokeWidth={w * 1.35} /><path d={arm} strokeWidth={w * 0.72} /><circle cx={h[0]} cy={h[1]} r={w * 1.06} fill={c} stroke="none" /></g>;
function Surya({ id }: { id: string }) {
  // The steps of a sun salutation. They follow one another, so the figure seems to move through them.
  const P: { h: [number, number]; b: string; arm: string; leg: string }[] = [
    { h: [0, -262], b: "M0-222V-122", arm: "M-4-214l-26 34 28 22M4-214l26 34-28 22", leg: "M-9-118V-6M9-118V-6" },
    { h: [-16, -256], b: "M-4-218C4-184 4-150 0-122", arm: "M-10-214C-30-262-38-298-46-330M-2-216C-12-262-20-300-28-334", leg: "M-9-118V-6M9-118V-6" },
    { h: [72, -96], b: "M58-130C44-156 20-160 0-126", arm: "M66-122 78-14M58-124 62-14", leg: "M-9-118V-6M9-118V-6" },
    { h: [108, -158], b: "M82-128 0-76", arm: "M84-120 92-10M78-118 74-10", leg: "M0-72 54-62 50-8M0-70-78-34-138-8" },
    { h: [116, -56], b: "M86-72 0-142", arm: "M90-68 142-10M84-66 126-10", leg: "M0-140-58-72-108-8M4-138-44-70-88-8" },
    { h: [94, -142], b: "M80-104C66-60 40-36 0-26", arm: "M84-98 92-10M76-96 72-10", leg: "M0-20-70-14-142-10" },
  ];
  const still = (x: number, y: number, s: number, i: number) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity=".9"><Body {...P[i]} c="var(--f3)" /></g>;
  return (<>
    <Sky id={id} x={930} y={330} r={168} />
    <g transform="translate(930 330)"><g className="turn slow" stroke="var(--f2)" strokeLinecap="round">{many(28, (i) => { const [a, b] = at(214, i * (360 / 28)), [c, d] = at(i % 2 ? 252 : 284, i * (360 / 28)); return <path key={i} d={`M${a} ${b}L${c} ${d}`} strokeWidth={i % 2 ? 7 : 11} />; })}</g></g>
    <path d="M-20 470c120-60 210-20 300-34s150-54 260-20 130 40 220 34 190-46 460-6v70H-20z" fill="var(--far)" opacity=".75" />
    <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--mid)" /><stop offset="1" stopColor="var(--ground)" /></linearGradient></defs>
    <rect x="-20" y="478" width="1240" height="130" fill={`url(#${id}s)`} /><g stroke="var(--orb)" strokeLinecap="round" opacity=".75">{[[930, 492, 250, 7], [902, 512, 190, 6], [956, 532, 210, 6], [920, 552, 130, 5], [944, 572, 90, 4], [500, 510, 110, 3], [1160, 546, 90, 3], [300, 560, 120, 3]].map(([x, y, w, s], i) => <path key={i} className="glint" style={wait(-i * 0.8)} d={`M${x - w / 2} ${y}h${w}`} strokeWidth={s} />)}</g>
    <path d="M-20 604c220-20 380 12 600-2s360-14 640 4v110H-20z" fill="var(--ground2)" />
    {still(604, 640, 0.52, 1)}{still(1160, 640, 0.52, 0)}
    <g transform="translate(918 664)"><rect x="-176" y="-9" width="352" height="22" rx="11" fill="var(--f2)" /><g transform="translate(0 -8)">{P.map((p, i) => <g key={i} className="pose" style={wait(i * 2.4 - 14.4)}><Body {...p} /></g>)}</g></g>
    <g className="fly" fill="none" stroke="var(--hi)" strokeWidth="4" strokeLinecap="round" opacity=".75"><path d="M600 150c9-9 18-7 22 2 5-9 14-11 22-2M656 186c7-7 14-6 18 2 4-8 11-9 18-2M560 196c7-7 14-6 18 2 4-8 11-9 18-2" /></g>
  </>);
}

function Akhada({ id }: { id: string }) {
  const plate = (x: number, h: number, c: string, k: number) => <rect key={k} x={x - 11} y={-h / 2} width="22" height={h} rx="7" fill={c} />;
  const club = (x: number, y: number, s: number, a: number, k: number) => <g key={k} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M-7-190h14v80c30 14 36 50 32 110h-78c-4-60 2-96 32-110z" fill="#a8622f" /><path d="M-39-28h78M-37-54h74" stroke="var(--f2)" strokeWidth="9" /><circle cy="-196" r="13" fill="#7d431c" /></g>;
  return (<>
    <Wall id={id} />
    {/* rays of a poster */}
    <g transform="translate(930 330)" fill="var(--far)" opacity=".8">{many(16, (i) => { const [a, b] = at(900, i * 22.5), [c, d] = at(900, i * 22.5 + 11); return <path key={i} d={`M0 0L${a} ${b}L${c} ${d}z`} />; })}</g>
    <circle cx="930" cy="318" r="214" fill="var(--orb)" /><circle cx="930" cy="318" r="214" fill="none" stroke="var(--f2)" strokeWidth="10" />
    {[560, 1180].map((x, i) => <g key={x} className="sway" style={sway(1.8, 5 + i, -i * 2, `${x}px 0px`)}><path d={`M${x} -10v${i ? 330 : 390}`} stroke="#b98246" strokeWidth="13" />{many(i ? 10 : 12, (k) => <path key={k} d={`M${x - 6} ${10 + k * 32}l12 13`} stroke="#8a5a2a" strokeWidth="4" />)}<circle cx={x} cy={i ? 326 : 386} r="17" fill="#b98246" /></g>)}
    <path d="M-20 592c200-16 420 8 640 0s400-8 600 0v120H-20z" fill="var(--mid)" /><path d="M-20 634c260-14 480 10 700 0s360-8 540 2v76H-20z" fill="var(--ground)" />
    {/* the lifter: the bar goes up, the arms follow */}
    <g transform="translate(930 610)">
      <g fill="none" stroke="var(--f1)" strokeLinecap="round" strokeLinejoin="round"><path d="M-24-150-62-78-48 0M24-150 62-78 48 0" strokeWidth="42" /><path d="M-74 4h34M40 4h34" strokeWidth="19" /></g>
      <path d="M-66-318h132c22 0 30 20 24 46l-32 134h-116l-32-134c-6-26 2-46 24-46z" fill="var(--f1)" /><path d="M-54-170H54v26H-54z" fill="var(--f2)" /><path d="M-10-172h20v30h-20z" fill="var(--f3)" /><circle cy="-364" r="37" fill="var(--f1)" /><path d="M-36-372h72v11h-72z" fill="var(--f2)" />
      <g fill="none" stroke="var(--f1)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="31"><g transform="translate(0 -300)"><g className="liftarm" style={{ transformOrigin: "0 0" }}><path d="M-74 4-118-66-104-150M74 4 118-66 104-150" /></g></g></g>
      <g transform="translate(0 -360)"><g className="lift"><rect x="-248" y="-7" width="496" height="14" rx="7" fill={"#8b98a5"} />{plate(-196, 176, "var(--f2)", 1)}{plate(-222, 136, "var(--f3)", 2)}{plate(-244, 96, "#8b98a5", 3)}{plate(196, 176, "var(--f2)", 4)}{plate(222, 136, "var(--f3)", 5)}{plate(244, 96, "#8b98a5", 6)}<circle cx="-104" cy="0" r="21" fill="var(--f1)" /><circle cx="104" cy="0" r="21" fill="var(--f1)" /></g></g>
    </g>
    {club(668, 656, 0.86, -9, 1)}{club(720, 664, 0.86, 7, 2)}
    <g transform="translate(1140 662)"><path d="M-28-54C-34-104 34-104 28-54" fill="none" stroke="var(--f1)" strokeWidth="14" /><circle cy="-32" r="42" fill="var(--f1)" /><path d="M-24 6h48v9h-48z" fill="var(--f1)" /><circle cy="-32" r="17" fill="var(--f2)" /></g>
    <g className="glow" fill="var(--mid)" opacity=".6"><ellipse cx="852" cy="622" rx="52" ry="9" /><ellipse cx="1010" cy="622" rx="52" ry="9" /></g>
  </>);
}

function Bazaar({ id }: { id: string }) {
  const awning = (x: number, y: number, w: number, a: string, b: string, k: number) => { const n = Math.round(w / 38), s = w / n; return <g key={k}><path d={`M${x + 20} ${y - 74}h${w - 40}l20 74H${x}z`} fill={a} />{many(n, (i) => i % 2 ? <path key={i} d={`M${f(x + 20 + (i * (w - 40)) / n)} ${y - 74}h${f((w - 40) / n)}L${f(x + (i + 1) * s)} ${y}h${f(-s)}z`} fill={b} /> : null)}<g className="cloth" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-k}s` }}>{many(n, (i) => <path key={i} d={`M${f(x + i * s)} ${y - 1}h${f(s)}v18a${f(s / 2)} ${f(s / 2)} 0 0 1-${f(s)} 0z`} fill={i % 2 ? b : a} />)}</g></g>; };
  const shop = (x: number, w: number, top: number, k: number) => <g key={k}><rect x={x} y={top} width={w} height={610 - top} fill={["var(--mid)", "var(--far)", "var(--mid)"][k % 3]} /><rect x={x + 16} y={330} width={w - 32} height={280} fill="var(--hi)" opacity=".82" /><rect x={x + 16} y={330} width={w - 32} height="280" fill="var(--orb)" opacity=".22" /></g>;
  const pot = (x: number, y: number, c: string, k: string) => <path key={k} d={`M${x - 15} ${y}h30c10-14 6-26-6-32v-7h-18v7c-12 6-16 18-6 32z`} fill={c} />, box = (x: number, y: number, c: string, k: string) => <g key={k}><rect x={x - 17} y={y - 30} width="34" height="30" rx="3" fill={c} /><path d={`M${x} ${y - 30}v30M${x - 17} ${y - 18}h34`} stroke="#fff" strokeWidth="4" opacity=".7" /></g>, roll = (x: number, y: number, c: string, k: string) => <g key={k}><rect x={x - 9} y={y - 46} width="18" height="46" rx="8" fill={c} /><ellipse cx={x} cy={y - 42} rx="9" ry="5" fill="#fff" opacity=".5" /></g>;
  const C = ["var(--f1)", "var(--f2)", "var(--f3)", "#fff4e0"], shelf = (x: number, w: number, kind: typeof pot, k: number) => many(3, (r) => <g key={`${k}${r}`}>{many(Math.floor(w / 44), (i) => kind(x + 24 + i * 44, 420 + r * 74, C[(i + r + k) % 4], `${r}${i}`))}<rect x={x} y={420 + r * 74} width={w} height="8" fill="var(--ground)" /></g>);
  return (<>
    <Sky id={id} x={660} y={150} r={56} />
    <path d="M-20 420V250h90v-44h70v80h70v-60h80v90h60v-120h100v70h80v-40h70v90h90v-70h560v174z" fill="var(--far)" opacity=".45" />
    {shop(530, 214, 208, 0)}{shop(744, 300, 168, 1)}{shop(1044, 190, 218, 2)}
    <g fill="var(--hi)"><rect x="774" y="186" width="240" height="54" rx="6" /><rect x="556" y="226" width="162" height="38" rx="5" /><rect x="1066" y="236" width="140" height="36" rx="5" /></g><g stroke="var(--f2)" strokeWidth="8" strokeLinecap="round"><path d="M802 213h118M944 213h42M580 245h76M676 245h18M1086 254h70M1174 254h12" /></g>
    {shelf(762, 264, pot, 0)}{shelf(548, 178, box, 1)}{shelf(1062, 156, roll, 2)}
    {awning(520, 326, 224, "var(--f3)", "#fff4e0", 1)}{awning(738, 326, 312, "var(--f1)", "#fff4e0", 2)}{awning(1040, 326, 200, "var(--f2)", "#fff4e0", 3)}
    {[776, 838, 958, 1014].map((x, i) => <g key={x} className="sway" style={sway(5, 3.4 + i * 0.4, -i, `${x}px 344px`)}><path d={`M${x} 344v26`} stroke="var(--hi)" strokeWidth="3" /><path d={`M${x - 17} 370h34l5 38h-44z`} fill={C[i % 4]} /><path d={`M${x - 9} 370c0-15 18-15 18 0`} stroke={C[i % 4]} strokeWidth="4" fill="none" /></g>)}
    <path d="M-20 606h1240v110H-20z" fill="var(--ground)" /><path d="M-20 606h1240v12H-20z" fill="var(--ground2)" /><g stroke="var(--ground2)" strokeWidth="3" opacity=".5">{many(12, (i) => <path key={i} d={`M${i * 110 - 30} 618l${(i - 7) * 20} 96`} />)}</g>
    <g>{[600, 640, 680].map((x, i) => <g key={x} transform={`translate(${x} 626)`}><path d="M-25 0l-5-28h60L25 0z" fill="#c98a4b" />{many(6, (k) => <circle key={k} cx={-20 + (k % 4) * 13} cy={-31 - Math.floor(k / 4) * 11} r="8.5" fill={["#e8502e", "#7db84a", "var(--f2)"][i]} />)}</g>)}</g>
    <g transform="translate(884 622)"><path d="M-22 0c0-76 6-104 22-104s22 28 22 104z" fill="var(--f3)" /><path d="M-22-6C0-40 10-70 6-98l14 10c6 24 4 50 2 88z" fill="var(--f2)" /><circle cy="-122" r="18" fill="#a9714a" /><path d="M-18-122a18 18 0 0 1 36 0c4 16-2 26-8 30 0-16-8-26-28-30z" fill="#1f1210" /></g><g transform="translate(948 622)"><path d="M-20 0c0-66 6-92 20-92s20 26 20 92z" fill="#fff4e0" /><circle cy="-110" r="17" fill="#8c5a38" /><path d="M-17-112a17 17 0 0 1 34 0z" fill="#1f1210" /><g className="hop"><path d="M16-60 44-72" stroke="#8c5a38" strokeWidth="9" strokeLinecap="round" /><path d="M36-72h26l3 26H33z" fill="var(--f1)" /></g></g>
    <g className="cross" style={wait(-20)}><g transform="translate(0 664)" fill="none" stroke="var(--hi)" strokeWidth="6"><circle cx="-44" r="30" /><circle cx="50" r="30" /><path d="M-44 0-18-44h50L50 0M-18-44 4 0h-48M32-44 4 0M26-62h20" strokeLinejoin="round" /><path d="M-10-50C-14-96 0-110 14-112L36-66" stroke="var(--f1)" strokeWidth="21" strokeLinecap="round" /><circle cx="18" cy="-138" r="15" fill="#8c5a38" stroke="none" /></g></g>
    <g>{many(13, (i) => { const x = 520 + i * 58, y = 116 + Math.sin((i / 12) * Math.PI) * 40; return <path key={i} className="sway" style={sway(7, 3 + (i % 4) * 0.4, -i * 0.4, `${x}px ${f(y)}px`)} d={`M${x - 18} ${f(y)}h36l-18 32z`} fill={C[i % 3]} />; })}<path d={`M480 104${many(13, (i) => `L${520 + i * 58} ${f(116 + Math.sin((i / 12) * Math.PI) * 40)}`).join("")}L1230 110`} fill="none" stroke="var(--hi)" strokeWidth="2.5" opacity=".6" /></g>
  </>);
}

function Saree({ id }: { id: string }) {
  const drape = (x: number, w: number, h: number, c: string, b: string, z: number, k: number) => { const u = w / 4; return (<g key={k} className="cloth" style={{ transformOrigin: `${x}px 84px`, animationDelay: `${-k * 1.4}s`, animationDuration: `${6 + (k % 3)}s` }}>
    <path d={`M${x} 84h${w}c10 ${h * 0.4} -14 ${h * 0.6} 4 ${h}c-${u} 16 -${u} -14 -${2 * u} 0s-${u} 14 -${2 * u + 4} 0c-14 -${h * 0.4} 10 -${h * 0.6} -4 -${h}z`} fill={c} /><g fill="#000" opacity=".1"><path d={`M${x + u * 0.8} 84c8 ${h * 0.4} -8 ${h * 0.7} 2 ${h}h${u * 0.5}c-8 -${h * 0.4} 6 -${h * 0.6} -2 -${h}z`} /><path d={`M${x + u * 2.6} 84c8 ${h * 0.4} -8 ${h * 0.7} 2 ${h}h${u * 0.6}c-8 -${h * 0.4} 6 -${h * 0.6} -2 -${h}z`} /></g>
    <path d={`M${x + 2} ${84 + h - 74}c${u} 14 ${u} -14 ${2 * u} 0s${u} 14 ${2 * u} 0v50c-${u} 14 -${u} -14 -${2 * u} 0s-${u} 14 -${2 * u} 0z`} fill={b} /><path d={`M${x + 4} ${84 + h - 92}c${u} 14 ${u} -14 ${2 * u} 0s${u} 14 ${2 * u - 4} 0`} fill="none" stroke={b} strokeWidth="6" />
    <g fill={b}>{many(z, (i) => many(3, (j) => <path key={`${i}${j}`} d={`M${f(x + u * (0.7 + j * 1.25) + (i % 2) * u * 0.6)} ${140 + i * 58}c8-10 16-8 16 2 0 9-10 14-16 18-6-4-16-9-16-18 0-10 8-12 16-2z`} transform={`translate(0 0)`} opacity=".9" />))}</g></g>); };
  return (<>
    <Wall id={id} /><circle cx="1010" cy="250" r="190" fill="var(--orb)" opacity=".55" />
    <g fill="none" stroke="var(--far)" strokeWidth="5" opacity=".8">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${20 + i * 320} 720V300c0-90 70-130 130-170 60 40 130 80 130 170v420`} />)}</g>
    <path d="M430 80h800" stroke="#8a5a2a" strokeWidth="13" strokeLinecap="round" /><circle cx="430" cy="80" r="13" fill="var(--f2)" />
    {drape(470, 112, 440, "var(--f3)", "var(--f2)", 5, 1)}{drape(604, 126, 496, "var(--f1)", "var(--f2)", 6, 2)}{drape(752, 118, 416, "#fff3dc", "var(--f1)", 5, 3)}{drape(892, 134, 480, "var(--f2)", "var(--f1)", 6, 4)}{drape(1048, 120, 424, "var(--f1)", "var(--f3)", 5, 5)}
    <path d="M-20 612h1240v100H-20z" fill="var(--ground)" /><path d="M-20 612h1240v9H-20z" fill="#fff" opacity=".2" />
    {/* the tailor's machine */}
    <g transform="translate(960 640)"><path d="M-236-24h452v20h-452z" fill="#8a5a2a" /><path d="M-212-4h15l-22 78h-15zM178-4h15l22 78h-15z" fill="#6b421c" />
      <path d="M-120-26h250v-19h-250z" fill="var(--hi)" /><path d="M66-45v-96c0-15-9-23-26-23H-94c-15 0-24 9-24 24v42h32v-30H8c14 0 20 7 20 20v63z" fill="var(--hi)" /><path d="M-76-150h96" stroke="var(--f2)" strokeWidth="6" strokeLinecap="round" /><circle cx="42" cy="-60" r="9" fill="var(--f2)" />
      <g transform="translate(92 -112)"><g className="turn" style={{ animationDuration: "2.2s" }}><circle r="35" fill="none" stroke="var(--hi)" strokeWidth="11" /><path d="M0-35V35M-35 0H35" stroke="var(--hi)" strokeWidth="6" /><circle cx="24" cy="-24" r="7" fill="var(--f1)" /></g></g>
      <g className="needle"><path d="M-102-98v40" stroke="#c9d2d8" strokeWidth="6" /></g><path d="M-228-40c40-14 80 6 120-6s50 8 90 2v12h-210z" fill="var(--f1)" /><path d="M-228-31h206" stroke="var(--f2)" strokeWidth="4" strokeDasharray="12 7" />
      {[["var(--f1)", 156], ["var(--f3)", 188]].map(([c, x], i) => <g key={i} transform={`translate(${x} -24)`}><rect x="-12" y="-36" width="24" height="30" rx="3" fill={String(c)} /><path d="M-15-39h30v7h-30zM-15-8h30v8h-30z" fill="#e8d4ae" /></g>)}</g>
  </>);
}

function Gali({ id }: { id: string }) {
  const win = (x: number, y: number, w: number, h: number, i: number) => <g key={`${x}${y}`}><rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx="4" fill="#fff" opacity=".8" /><rect x={x} y={y} width={w} height={h} fill="var(--f3)" /><rect className="twinkle" style={wait(-i * 1.1, { animationDuration: `${5 + (i % 4)}s` })} x={x} y={y} width={w} height={h} fill="var(--orb)" /><path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke="#fff" strokeWidth="4" opacity=".85" /></g>;
  return (<>
    <Sky id={id} x={640} y={160} r={62} />
    <g className="cloud" fill="#fff" opacity=".6"><path d="M80 190h180a34 34 0 0 0-18-60 58 58 0 0 0-106-16 42 42 0 0 0-56 76zM440 110h130a24 24 0 0 0-12-44 40 40 0 0 0-74-12 30 30 0 0 0-44 56z" /></g>
    <path d="M-20 600V430h120v-60h100v90h90v-130h130v80h100v-50h120v240z" fill="var(--far)" />
    {/* three homes */}
    <g><rect x="560" y="300" width="190" height="310" fill="var(--mid)" /><path d="M540 306 655 214l115 92z" fill="var(--f1)" /><path d="M540 306 655 214l115 92h-18L655 232l-97 74z" fill="#fff" opacity=".25" />{win(592, 344, 48, 56, 1)}{win(672, 344, 48, 56, 2)}{win(592, 452, 48, 56, 3)}<path d="M668 610V478a28 28 0 0 1 56 0v132z" fill="var(--f3)" /><circle cx="712" cy="548" r="5" fill="var(--f2)" /></g>
    <g><rect x="764" y="188" width="236" height="422" fill="#fdf4e3" /><rect x="752" y="172" width="260" height="22" fill="var(--f3)" />{[0, 1, 2].map((r) => <g key={r}>{win(792, 224 + r * 106, 58, 60, 4 + r)}<g><path d={`M886 ${296 + r * 106}h104v8H886z`} fill="var(--f3)" /><path d={many(9, (i) => `M${892 + i * 12} ${266 + r * 106}v32`).join("")} stroke="var(--f3)" strokeWidth="4" /><path d={`M886 ${264 + r * 106}h104`} stroke="var(--f3)" strokeWidth="6" /></g></g>)}{win(904, 220, 58, 42, 8)}{win(904, 432, 58, 42, 9)}
      {/* washing on the balcony */}<g className="sway" style={sway(2.5, 3.6, 0, "938px 318px")}><path d="M880 318h116" stroke="var(--hi)" strokeWidth="2.5" /><path d="M888 318h26v38h-26z" fill="var(--f1)" /><path d="M922 318h22v30h-22z" fill="var(--f2)" /><path d="M952 318h30v42h-30z" fill="#fff" stroke="var(--f3)" strokeWidth="2" /></g></g>
    {/* the wall being painted */}
    <g><rect x="1014" y="252" width="210" height="358" fill="#fff" /><g className="paintup" style={{ transformOrigin: "1120px 560px" }}><rect x="1040" y="300" width="150" height="260" fill="var(--f2)" /></g><path d="M1000 262 1120 168l130 94z" fill="var(--ground2)" />
      <g transform="translate(1076 610)" stroke="#a8713a" strokeWidth="8" strokeLinecap="round"><path d="M-34 0-12-214M34 0 12-214" />{many(6, (i) => <path key={i} d={`M${-30 + i * 3.4} ${-30 - i * 32}h${60 - i * 6.8}`} />)}</g>
      <g transform="translate(1076 454)"><path d="M-10 0v52M10 0v52" stroke="var(--hi)" strokeWidth="16" strokeLinecap="round" /><path d="M-23-66h46v72h-46z" fill="var(--f1)" /><circle cy="-88" r="19" fill="#a9714a" /><path d="M-23-92h46v-8a23 23 0 0 0-46 0z" fill="var(--f3)" /><g className="rollup"><path d="M14-50 58-4" stroke="#a9714a" strokeWidth="11" strokeLinecap="round" /><path d="M58-4 84-46" stroke="var(--hi)" strokeWidth="6" /><rect x="66" y="-74" width="50" height="27" rx="10" fill="var(--f1)" /></g></g></g>
    {[520, 1010].map((x, i) => <g key={x} transform={`translate(${x} 610)`}><path d="M-7 0v-74h14V0z" fill="#7a4a2a" /><g className="sway" style={sway(2, 6, -i * 2, "0px -60px")}><circle cy="-116" r="50" fill="#3f8a5c" /><circle cx="-28" cy="-88" r="32" fill="#54a372" /><circle cx="28" cy="-92" r="30" fill="#357a50" /></g></g>)}
    <path d="M-20 606h1240v110H-20z" fill="var(--ground)" /><path d="M-20 606h1240v14H-20z" fill="var(--ground2)" /><g stroke="#fff" strokeWidth="6" strokeDasharray="46 34" opacity=".7"><path d="M-20 672h1240" /></g>
    {/* the van that is on its way to you */}
    <g className="cross" style={wait(-29, { animationDuration: "36s" })}><g transform="translate(0 668)"><g className="bob" style={{ animationDuration: "1.1s" }}><path d="M-128-22v-84c0-9 6-15 15-15H42c20 0 32 14 48 44l34 8c8 3 11 9 11 17v30z" fill="var(--f1)" /><path d="M-128-52h262" stroke="#fff" strokeWidth="9" /><path d="M38-108h8c14 0 22 12 34 34H38z" fill="var(--orb)" /><path d="M-86-90h72M-86-74h46" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><path d="M-116-128h120M-100-128v9M-8-128v9" stroke="var(--hi)" strokeWidth="6" /><path d="M-110-138h108" stroke="#a8713a" strokeWidth="7" /><circle className="glow" cx="134" cy="-34" r="11" fill="var(--f2)" /></g>{[-76, 84].map((x) => <g key={x} transform={`translate(${x} -16)`}><circle r="22" fill="var(--hi)" /><g className="turn" style={{ animationDuration: "1.6s" }}><circle r="10" fill="#dfe5ea" /><path d="M0-10V10M-10 0H10" stroke="var(--hi)" strokeWidth="3" /></g></g>)}</g></g>
  </>);
}

function Toolbox({ id }: { id: string }) {
  const gear = (x: number, y: number, r: number, n: number, c: string, back: boolean, sec: number, k: number) => { const d = many(n * 4, (i) => { const [a, b] = at(i % 4 === 1 || i % 4 === 2 ? r : r * 0.83, (i / (n * 4)) * 360); return `${i ? "L" : "M"}${a} ${b}`; }).join("") + "z"; return <g key={k} transform={`translate(${x} ${y})`}><g className={`turn ${back ? "back" : ""}`} style={{ animationDuration: `${sec}s` }}><path d={d} fill={c} stroke={c} strokeWidth="5" strokeLinejoin="round" /><circle r={r * 0.36} fill="var(--sky2)" />{many(5, (i) => { const [a, b] = at(r * 0.6, i * 72); return <circle key={i} cx={a} cy={b} r={r * 0.1} fill="var(--sky2)" />; })}</g></g>; };
  const hung = (x: number, y: number, k: number, art: ReactNode) => <g key={k}><circle cx={x} cy={y} r="8" fill="var(--hi)" /><g className="sway" style={sway(3.2, 4 + (k % 3) * 0.7, -k * 1.1, `${x}px ${y}px`)}><g transform={`translate(${x} ${y})`}>{art}</g></g></g>;
  return (<>
    <Wall id={id} /><g fill="var(--far)">{many(8, (r) => many(24, (c) => <circle key={`${r}${c}`} cx={c * 52 + 6} cy={30 + r * 60} r="5.5" />))}</g>
    {gear(1078, 236, 104, 14, "var(--f3)", false, 16, 1)}{gear(935, 162, 62, 9, "var(--f2)", true, 10.3, 2)}{gear(1194, 372, 74, 10, "var(--f1)", true, 11.4, 3)}
    {hung(590, 96, 1, <><path d="M-9 6h18v176h-18z" fill="#c98a4b" /><path d="M-62 160h96c20 0 30 10 34 26H34v26H-26v-26h-36z" fill="var(--hi)" transform="translate(0 6)" /></>)}
    {hung(706, 80, 2, <><path d="M-12 40a30 30 0 1 1 24 0v150a30 30 0 1 1-24 0z" fill="var(--f1)" /><circle cy="14" r="13" fill="var(--sky2)" /><path d="M-11 208l11 22 11-22v38h-22z" fill="var(--sky2)" /></>)}
    {hung(806, 92, 3, <><path d="M-13 4h26v84c0 8-26 8-26 0z" fill="var(--f2)" /><path d="M-5 92H5v116l-5 14-5-14z" fill="#8fa0ad" /></>)}
    <path d="M-20 540h1240v32H-20z" fill="var(--mid)" /><path d="M-20 540h1240v8H-20z" fill="#fff" opacity=".28" /><path d="M-20 572h1240v140H-20z" fill="var(--ground)" /><g stroke="var(--ground2)" strokeWidth="6" opacity=".7"><path d="M-20 618H1220M-20 664H1220" /></g>
    {/* toolbox, open */}
    <g transform="translate(850 540)"><path d="M-150-12v-90h300v90z" fill="var(--f1)" /><path d="M-150-102h300v22h-300z" fill="#000" opacity=".16" /><path d="M-22-78h44v28h-44z" fill="var(--f2)" /><path d="M-158-12h316V0h-316z" fill="var(--hi)" />
      <g><path d="M-120-102v-74l14-14 14 14v74z" fill="#8fa0ad" /><path d="M-70-102l-12-92h22l12 92z" fill="#c98a4b" /><path d="M-14-102v-62h-13v-22h52v22H12v62z" fill="var(--f3)" /><path d="M50-102c-6-40 0-66 20-90 14 26 18 54 10 90z" fill="var(--f2)" /><path d="M104-102v-92h26v92z" fill="var(--hi)" /><path d="M104-172h26M104-150h26M104-128h26" stroke="var(--f2)" strokeWidth="4" /></g>
      <path d="M-104-102C-104-240 104-240 104-102" fill="none" stroke="var(--hi)" strokeWidth="13" /></g>
    {/* the tap that needs you */}
    <g transform="translate(1108 420)"><path d="M112-36H26C-14-36-26-14-26 24h40C14 10 18 4 34 4h78z" fill="#8fa0ad" /><path d="M112-46h22v60h-22z" fill="var(--hi)" /><path d="M44-36v-26h20v26z" fill="#8fa0ad" /><path d="M18-76h72v16H18z" fill="var(--f1)" /><path d="M-32 22h52v13h-52z" fill="var(--hi)" /><g className="fall"><path d="M-6 42c9 13 13 19 13 26a13 13 0 0 1-26 0c0-7 4-13 13-26z" fill="var(--f3)" /></g></g>
    <g transform="translate(1102 612)"><ellipse className="ripple" rx="60" ry="13" fill="none" stroke="var(--f3)" strokeWidth="5" /><ellipse className="ripple" style={wait(-0.9)} rx="60" ry="13" fill="none" stroke="var(--f3)" strokeWidth="5" /></g>
    <g transform="translate(640 540)"><rect x="-64" y="-36" width="128" height="36" rx="6" fill="var(--f2)" /><rect x="-15" y="-29" width="30" height="22" rx="11" fill="#fff" /><circle className="bob" cx="0" cy="-18" r="7" fill="#7db84a" /></g>
  </>);
}

export const TRADE_SCENES = { aaina: Aaina, mehendi: Mehendi, phala: Phala, library: Library, chai: Chai, bakery: Bakery, surya: Surya, akhada: Akhada, bazaar: Bazaar, saree: Saree, gali: Gali, toolbox: Toolbox };
