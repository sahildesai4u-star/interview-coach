import type { WorldId } from "./types.ts";

type P = { sky1: string; sky2: string; sky3: string; orb: string; far: string; mid: string; ground: string; ground2: string; f1: string; f2: string; f3: string; hi: string; bg: string; ink: string; soft: string; line: string; tint: string; band: string; bandink: string; btn: string; btnink: string; pop: string };
export type World = { name: string; for: string; font: string; weight: number; tones: [P, P]; toneNames: [string, string] };
const p = (scene: string, page: string): P => {
  const [sky1, sky2, sky3, orb, far, mid, ground, ground2, f1, f2, f3, hi] = scene.split(" "), [bg, ink, soft, line, tint, band, bandink, btn, btnink, pop] = page.split(" ");
  return { sky1, sky2, sky3, orb, far, mid, ground, ground2, f1, f2, f3, hi, bg, ink, soft, line, tint, band, bandink, btn, btnink, pop };
};

/** Six drawn places. Each has its own lettering, colours for day and evening, and a scene in components/scenes.tsx. */
export const WORLD: Record<WorldId, World> = {
  neem: { name: "Neem courtyard", for: "Family doctors, ayurveda, homeopathy", font: '"Eczar Variable", "Hind", serif', weight: 650, toneNames: ["Morning", "Evening"], tones: [
    p("#bfe6e0 #e2f3d9 #fff3c4 #ffe27a #9ccbb0 #ecc894 #cf9660 #a96f42 #2f7d4f #6db35a #6b4429 #12352a", "#ffffff #14302a #4c665d #d5e3da #eaf5e6 #1d4f3b #f2faef #1d4f3b #ffffff #a8421a"),
    p("#1d3b52 #456476 #e9a96b #ffe9b8 #33566a #8a6a52 #5a4336 #33261f #1d4a3a #3f7a52 #2b1c14 #fff6e3", "#ffffff #17303f #4d6470 #d6e0e6 #eaf1f4 #1d3b52 #f4f9fb #1d3b52 #ffffff #9a4a12")] },
  kites: { name: "Kites over the terrace", for: "Children's clinics", font: '"Baloo 2 Variable", "Hind", sans-serif', weight: 700, toneNames: ["Afternoon", "Sunset"], tones: [
    p("#83cbf3 #bfe5fa #fdf1d2 #fff2b0 #9fb9cf #f08a5d #d9573f #8e3b46 #ff3d6e #ffc21a #6a3fc8 #0e2a47", "#ffffff #14263f #4f6078 #d8e3ee #fff1d6 #2b3fa8 #ffffff #2b3fa8 #ffffff #c2215b"),
    p("#3a2a6b #97477c #ff9e6b #ffd98a #5c3c74 #4a2c5c #2f1d45 #1e1330 #ff5c8a #ffd23f #57c7e3 #fff4e6", "#ffffff #2a1d4a #5f5478 #e2dcec #fcebe6 #3a2a6b #fff7f0 #3a2a6b #ffffff #b02a5c")] },
  lotus: { name: "Lotus pond", for: "Women's health and maternity", font: '"Rozha One", "Hind", serif', weight: 400, toneNames: ["Dawn", "Moonlight"], tones: [
    p("#f9c9d4 #fbe3dc #fff4d9 #fff6cf #c6b3d6 #8fb7b5 #5e9ea3 #2f6f7a #e9548a #ffb6cb #3f8f6b #4a1233", "#ffffff #3b1730 #705566 #ebd9e1 #fdeef1 #5b1e45 #fff3f6 #8a1f56 #ffffff #8a1f56"),
    p("#25224f #4c4480 #a983a8 #fff7e0 #3c3768 #2f4a6b #27506b #142c47 #e86a9b #ffc4d6 #2f7a68 #fdf1f6", "#ffffff #25224f #5d5a7c #dedcea #f1eef8 #25224f #f7f4ff #4c3a8c #ffffff #9a2b63")] },
  mogra: { name: "Mogra strings", for: "Dental, skin and hair", font: '"Gotu", "Hind", serif', weight: 400, toneNames: ["Sunny", "Evening"], tones: [
    p("#ffd65c #ffe382 #fff1b8 #fff3b0 #f2b93b #e39a2d #c46a2b #8f4420 #ffffff #efe6c4 #3e7c4a #3a2205", "#ffffff #33240f #6b5a40 #eadfc6 #fff4cf #274e3a #f8fbef #274e3a #ffffff #a3431a"),
    p("#0f4a46 #1c6b62 #6fa88c #ffe9a8 #0c3d3a #7a4a22 #5a3216 #3a200e #fffdf2 #dce8d2 #8cc27a #f6fff4", "#ffffff #10332f #4a6662 #d2e2de #e6f3ec #0f4a46 #f3fffb #0f4a46 #ffffff #9c4a12")] },
  sealink: { name: "Bridge over the bay", for: "Bones, physiotherapy, heart, surgery", font: '"Khand", "Hind", sans-serif', weight: 600, toneNames: ["Clear day", "Dusk"], tones: [
    p("#9bd8dc #cdefea #f4fbea #fff5c2 #7fb4bf #5a9aa8 #1f7f92 #0e4f63 #f7f9fa #c3d6dc #e4572e #08303d", "#ffffff #0b2f3b #48636c #d3e2e5 #e3f4f3 #0e4f63 #f0fbfb #0e4f63 #ffffff #b83c17"),
    p("#1a2a4f #b14e68 #ffb26b #ffe2a6 #4a3a62 #3a3560 #2a3b66 #141f3d #fbe9d8 #d9b8a8 #ffd166 #fff3e6", "#ffffff #1a2a4f #535f7d #dadfeb #f3eef6 #1a2a4f #f5f7ff #1a2a4f #ffffff #a8324a")] },
  jaali: { name: "Carved stone screen", for: "Hospitals, polyclinics, eyes, labs, scans", font: '"Palanquin Dark", "Hind", sans-serif', weight: 600, toneNames: ["Daylight", "Lamplight"], tones: [
    p("#d4dff4 #e6edf9 #f7f9fd #ffd98a #c3d0ea #b9c7e2 #a9b9da #8da0c8 #ffffff #aebedd #f2a93b #14224a", "#ffffff #14224a #515d80 #d8deec #edf1fa #1c2f6b #f3f6ff #1c2f6b #ffffff #944700"),
    p("#1b1f4b #2a2f68 #45458a #ffc766 #232759 #30356f #23275a #15183b #4a4f9b #6a6fc0 #ffc766 #fff6df", "#ffffff #1b1f4b #575b80 #dcdeec #f0f0f9 #1b1f4b #f6f5ff #1b1f4b #ffffff #8f4a00")] },
};
export const vars = (w: WorldId, tone: 0 | 1): Record<string, string | number> => ({ ...Object.fromEntries(Object.entries(WORLD[w].tones[tone]).map(([k, v]) => [`--${k}`, v])), "--disp": WORLD[w].font, "--dw": WORLD[w].weight });
