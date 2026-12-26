import { LETTER, PAINT } from "./looks.ts";
import type { Site, WorldId } from "./types.ts";

type P = { sky1: string; sky2: string; sky3: string; orb: string; far: string; mid: string; ground: string; ground2: string; f1: string; f2: string; f3: string; hi: string; bg: string; ink: string; soft: string; line: string; tint: string; band: string; bandink: string; btn: string; btnink: string; pop: string };
export type World = { name: string; for: string; font: string; weight: number; tones: [P, P]; toneNames: [string, string] };
const p = (scene: string, page: string): P => {
  const [sky1, sky2, sky3, orb, far, mid, ground, ground2, f1, f2, f3, hi] = scene.split(" "), [bg, ink, soft, line, tint, band, bandink, btn, btnink, pop] = page.split(" ");
  return { sky1, sky2, sky3, orb, far, mid, ground, ground2, f1, f2, f3, hi, bg, ink, soft, line, tint, band, bandink, btn, btnink, pop };
};

/** Twelve drawn places. Each has its own lettering, colours for day and evening, and a scene in components/scenes.tsx. */
export const WORLD: Record<WorldId, World> = {
  rangoli: { name: "Rangoli at the door", for: "Women's health, skin, ayurveda, any new clinic", font: '"Yatra One", "Hind", serif', weight: 400, toneNames: ["Morning", "Diwali night"], tones: [
    p("#f7dcc0 #fbe9d3 #fff3e2 #ffffff #eec39c #d98a5b #e7b183 #c98452 #d81f5f #ff9d1c #1f8a70 #3d1226", "#ffffff #34122a #6a4a5c #ecd9e1 #fdf0ea #7a1746 #fff5ee #7a1746 #ffffff #a8330f"),
    p("#3c1230 #5a1c3f #8a3a45 #fff0d0 #521a3b #6d2a45 #4a1a34 #300d24 #ff4f8b #ffb52e #3fc7a6 #fff2e2", "#ffffff #34122a #6a4a5c #ecd9e1 #faeef3 #3c1230 #fff2ea #5a1c3f #ffffff #a62256")] },
  mor: { name: "Peacock in the rain clouds", for: "Eye clinics, women's health, wellness", font: '"Rozha One", "Hind", serif', weight: 400, toneNames: ["Clear morning", "Before the rain"], tones: [
    p("#cdeee4 #e6f7e8 #fdf6d2 #fff0b0 #a5d6c4 #7fbf9c #5d9f6c #3a7550 #0f8f8a #1fb58f #e8a21c #082f3e", "#ffffff #0b2f3d #466270 #cfe2e2 #e3f5ef #0b4a5c #effcf9 #0b4a5c #ffffff #9c4408"),
    p("#1b2b4c #2d4a70 #5b7f94 #dfe9f2 #27406a #22506a #1d4a4d #0f2c34 #17b0a4 #37d3a4 #ffc23d #f2fbff", "#ffffff #12243f #50617b #d3dde8 #e9f1f7 #1b2b4c #f3f9ff #1b2b4c #ffffff #96500a")] },
  mela: { name: "Giant wheel at the mela", for: "Children's clinics, dental", font: '"Modak", "Hind", sans-serif', weight: 400, toneNames: ["Holiday noon", "Lights on"], tones: [
    p("#8fdcf5 #c3eefb #fff4cf #fff5b8 #b8dbe6 #8fc6a0 #6cae7c #478a63 #ef3e5b #ffc21f #2f5bd8 #0b2b4c", "#ffffff #10263f #4d607a #d5e2ee #fff2d8 #c21f43 #ffffff #c21f43 #ffffff #a5245f"),
    p("#1c1748 #43246d #a5427c #ffd98a #2b2060 #3a2368 #27194f #170f35 #ff4d6d #ffd23f #46d1e8 #fff6e4", "#ffffff #1f1747 #5b5480 #dfdaee #f6ecf8 #2a1c62 #fff6ea #2a1c62 #ffffff #b0225a")] },
  warli: { name: "Warli dance", for: "Family doctors, village and community clinics", font: '"Kalam", "Hind", cursive', weight: 700, toneNames: ["Red earth", "Indigo night"], tones: [
    p("#7c2f1c #8a3a22 #9d4a2c #fff3df #6d2817 #6d2817 #5e2113 #4a180d #fff3df #f6c98a #ffffff #fff6e8", "#ffffff #3a1a10 #6d4b3e #ead6cb #fbeee4 #7c2f1c #fff6ea #7c2f1c #ffffff #94380f"),
    p("#141c3f #1d2850 #2b3a68 #f3ead2 #101734 #101734 #0c122b #080c1e #f7efda #ffc86b #ffffff #fdf5e2", "#ffffff #151d40 #525b7c #d8dcea #edeff7 #141c3f #fbf5e6 #1d2850 #ffffff #94500a")] },
  diya: { name: "Lamps on the river", for: "Ayurveda, mental health, care for elders", font: '"Tillana", "Hind", cursive', weight: 700, toneNames: ["Before sunrise", "Night"], tones: [
    p("#f6c7a4 #fbdcc0 #ffeecf #fff6da #d9a58d #b98573 #8d7f93 #56597d #ffb43a #ff7a2e #a8482a #3b1626", "#ffffff #361a2a #6b5262 #ead8dc #fdefe6 #47305c #fff5ec #6d2b3c #ffffff #a1400f"),
    p("#0e1733 #1c2750 #4b3a6b #fff1c9 #18203f #26264d #17254d #0a1129 #ffc04d #ff8b3d #c65a34 #fff4e0", "#ffffff #141d3c #525a78 #d9dcea #eef0f8 #111b3d #fff6e6 #1c2750 #ffffff #9a4508")] },
  barsaat: { name: "First day of the monsoon", for: "Chest, ENT, family doctors", font: '"Khand", "Hind", sans-serif', weight: 600, toneNames: ["Afternoon rain", "Street lights"], tones: [
    p("#a9c7cf #c9dfe0 #e4eee6 #f4f7ec #90b2ba #7aa39c #6f8b92 #47636c #ffbf1f #e6394a #1f7ab8 #0a2831", "#ffffff #0e2a33 #4a636b #d0dfe2 #e5f1f1 #123f4d #effafb #123f4d #ffffff #ad2836"),
    p("#1a2a3c #2c4356 #56707a #ffe1a0 #223649 #2a4048 #26373f #131f29 #ffc533 #ff5a5f #4fb3e8 #f1f8fb", "#ffffff #15242f #4f606c #d3dde3 #e9f0f4 #17303f #f2f9fc #17303f #ffffff #a82c3a")] },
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
  // Drawn for the other kinds of business.
  aaina: { name: "Mirrors with bulbs", for: "Salons and barbers", font: '"Gotu", "Hind", serif', weight: 400, toneNames: ["Morning light", "Bulbs on"], tones: [
    p("#cfe8dc #e3f2e9 #f6faf0 #fff2b8 #a9d0c0 #7b4a3a #d9a2a0 #b97a7c #e0576b #f4b63f #2f5d62 #0f2e33", "#ffffff #14302f #4c6664 #d3e5df #eaf6f0 #17494c #effcf8 #17494c #ffffff #b5304a"),
    p("#2a1233 #4a1d4d #7c2f5c #ffe2a0 #3b1a45 #5a2c2a #2b1230 #180a1e #ff5f86 #ffc45a #56c7c0 #fff0f3", "#ffffff #2b1230 #64506a #e5d8e6 #f8eef6 #2a1233 #fff3f6 #4a1d4d #ffffff #b0225a")] },
  mehendi: { name: "Mehendi on an open hand", for: "Beauty parlours, bridal make-up, nails", font: '"Tillana", "Hind", cursive', weight: 700, toneNames: ["Mehendi morning", "Sangeet night"], tones: [
    p("#d9e7b0 #ebf0c9 #f8f4dd #fff6c8 #bccf88 #8ba34f #6b8338 #465a22 #8a2f12 #f28c1c #e8467c #2b2a0c", "#ffffff #2a2b12 #5d5f40 #dfe3c6 #f3f6e1 #5a2410 #fff6ea #5a2410 #ffffff #a33a0b"),
    p("#1d1a3a #3b1f4e #73304f #ffd98a #2a2148 #3a2a2a #241b33 #140f1f #7d2a12 #ffab2e #ff6f91 #fff3dc", "#ffffff #241a33 #5d5270 #e0d9e8 #f5eef7 #2b1c42 #fff4e4 #3b1f4e #ffffff #a8330f")] },
  phala: { name: "Chalk on the blackboard", for: "School tuition and exam classes", font: '"Kalam", "Hind", cursive', weight: 700, toneNames: ["First period", "Evening batch"], tones: [
    p("#2f5b4c #376456 #3d6d5e #f6f2d8 #264c3f #a8683a #d8b98c #a97f4f #ffffff #ffd54a #ff9db1 #f7fbf4", "#ffffff #17332a #4c6359 #d4e2da #eaf4ee #234a3d #f2fbf5 #234a3d #ffffff #a8451a"),
    p("#1c2340 #232c50 #2c3761 #ffe29a #171d36 #6b4530 #30324a #1d1f33 #f3f6ff #ffd54a #7fe0d0 #f5f7ff", "#ffffff #1c2340 #545c7c #d9ddec #eef0f9 #1c2340 #f4f6ff #232c50 #ffffff #9a4a08")] },
  library: { name: "Desk by the window", for: "Languages, computers, music and art classes", font: '"Eczar Variable", "Hind", serif', weight: 650, toneNames: ["Afternoon", "Reading lamp"], tones: [
    p("#c9d4fb #dde4fd #f4f3ff #fff3c0 #aab8ee #8b5a3c #6f4329 #4b2b18 #e4483c #f5b52e #2a6fd1 #1a2150", "#ffffff #1b2350 #545c82 #d8ddf0 #eef1fd #29367f #f3f5ff #29367f #ffffff #b63a1d"),
    p("#131a35 #1e2a52 #33427a #ffd77a #1a2447 #5a3a2a #3a2418 #22140c #ff6b57 #ffc94a #5fa8ff #eef2ff", "#ffffff #18204a #555d80 #d9ddec #eff1f9 #18204a #f2f5ff #1e2a52 #ffffff #a0480b")] },
  chai: { name: "Chai at the old cafe", for: "Cafes, restaurants, tiffin", font: '"Rozha One", "Hind", serif', weight: 400, toneNames: ["Morning", "Evening rush"], tones: [
    p("#8fd0c4 #b5e1d6 #dff2e6 #fff0bf #6fb5a8 #7a3f22 #f4ead6 #c2392b #b5521b #e8a33a #1d4c4a #0d3331", "#ffffff #12302e #4b6663 #d0e4df #e7f5f0 #6b2f17 #fff5ea #6b2f17 #ffffff #a6321a"),
    p("#3a1712 #6b2a1a #b5532a #ffd98c #4c1f16 #3a1d12 #e9d2b0 #7a2b1d #d0651f #ffbf4f #1f1210 #fff3df", "#ffffff #3a1712 #6f5249 #ead9d0 #faf0e9 #3a1712 #fff5e8 #6b2a1a #ffffff #a1400f")] },
  bakery: { name: "Cake on the counter", for: "Home bakers, sweets, ice cream", font: '"Baloo 2 Variable", "Hind", sans-serif', weight: 700, toneNames: ["Fresh out", "Party night"], tones: [
    p("#ffc9d3 #ffdfe4 #fff3ee #fffbe0 #f7a9ba #f6efe2 #8fcdbd #5aa391 #e2436a #7a4327 #f9c23c #4a1023", "#ffffff #421426 #71525f #efd8df #fdeff2 #8a1f45 #fff2f5 #8a1f45 #ffffff #a32a5a"),
    p("#16343b #1f4a50 #3f7a75 #ffe6a8 #123038 #e8ddcb #12383c #0b2226 #ff7a98 #8a4e2e #ffd050 #eefcf8", "#ffffff #12323a #4c666b #d2e1e2 #e8f3f3 #16343b #effbfa #1f4a50 #ffffff #a3284f")] },
  surya: { name: "Sun salutation by the sea", for: "Yoga, dance fitness, wellness", font: '"Palanquin Dark", "Hind", sans-serif', weight: 600, toneNames: ["Sunrise", "Moonrise"], tones: [
    p("#ff9f6b #ffc48a #ffe9bd #fff7d6 #e98a6a #5f8fa6 #3c6b80 #214657 #7a1f3d #ffdd6b #1f7a6d #451324", "#ffffff #3d1626 #70505d #f0dad6 #fdf0e8 #5e1a35 #fff4ec #7a1f3d #ffffff #a63a10"),
    p("#111f3f #1f3a63 #40658a #fdf4d8 #18294f #1d3c5c #142a45 #0b1930 #f4c27a #fff0c9 #3fae9b #eef6ff", "#ffffff #12213f #51607b #d6deea #ecf2f8 #111f3f #f1f7ff #1f3a63 #ffffff #9a4a10")] },
  akhada: { name: "Akhada and iron", for: "Gyms, martial arts, sports coaching", font: '"Khand", "Hind", sans-serif', weight: 600, toneNames: ["Early hours", "Late session"], tones: [
    p("#ffd23f #ffdf6e #fff0b0 #ffffff #f2b92e #b5482a #93351d #5f1f10 #16264f #e8442f #1f8a8a #16204a", "#ffffff #141c40 #525a78 #dcdfec #fff5d0 #16264f #fff7da #16264f #ffffff #b3311b"),
    p("#0f1420 #1b2436 #2e3c55 #ff5a36 #151c2b #5a2417 #3a160e #1f0b07 #f2f5fa #ff5a36 #ffcf3f #f5f8ff", "#ffffff #141b2b #525c70 #d8dde6 #eef1f5 #0f1420 #f7f9fd #1b2436 #ffffff #b5300f")] },
  bazaar: { name: "Awnings in the bazaar", for: "Shops of every kind", font: '"Yatra One", "Hind", serif', weight: 400, toneNames: ["Shutters up", "Lights on"], tones: [
    p("#7fd1e0 #b2e5ea #eafaf0 #fff3b5 #f0a35e #e06a3c #c7895a #8a5632 #d81f4a #ffbe1a #12837a #0a2f3b", "#ffffff #10303b #4c646c #d1e1e4 #e6f5f4 #0f5d63 #effcfb #0f5d63 #ffffff #b5263c"),
    p("#1a1440 #3a1d66 #8a2f70 #ffd98a #2b1d55 #5d2350 #2f1c3e #1a0f26 #ff4774 #ffc93c #3fd0bd #fff2e4", "#ffffff #201848 #5b5480 #dedaee #f3effb #241a52 #fff3ea #2b1d66 #ffffff #b0225a")] },
  saree: { name: "Sarees in the breeze", for: "Boutiques and tailors", font: '"Rozha One", "Hind", serif', weight: 400, toneNames: ["Terrace", "Showroom"], tones: [
    p("#f9d6dc #fbe6e2 #fff6ea #fff3c9 #e7b0c0 #c78aa6 #9c3c6c #6b1f4a #b3123f #f1a81f #0e6f72 #4a0f2c", "#ffffff #43122c #745465 #edd8e1 #fcf0f1 #6b1f4a #fff3f4 #8a1d4c #ffffff #9c4a06"),
    p("#0b3b40 #12575a #3b8a82 #ffe6a6 #0a3338 #14494c #08282c #04181b #ff5c86 #ffc445 #8fe0c8 #f1fffa", "#ffffff #0d353a #4a6669 #cfe1e1 #e6f4f2 #0b3b40 #f1fffb #12575a #ffffff #a3284f")] },
  gali: { name: "A lane of homes", for: "Cleaning, painting, any service at home", font: '"Baloo 2 Variable", "Hind", sans-serif', weight: 700, toneNames: ["Working hours", "Lights come on"], tones: [
    p("#a6d8f5 #cfeafb #fdf6df #ffe98f #b7c9d6 #f3b27a #8d9aa5 #5f6b76 #e8503a #ffc533 #2d7dc4 #112b42", "#ffffff #13293d #4f6273 #d5e0e9 #eaf3f9 #184a73 #f0f8ff #184a73 #ffffff #b23a1c"),
    p("#14203c #2b3a63 #5b5078 #ffe7b0 #1d2a4a #3a3f63 #232c40 #141a29 #ff7058 #ffd35a #5db4f2 #f2f6ff", "#ffffff #15213d #535f7c #d8deea #edf1f8 #14203c #f3f7ff #24345c #ffffff #a63f10")] },
  toolbox: { name: "The workshop wall", for: "Repairs, plumbing, carpentry", font: '"Khand", "Hind", sans-serif', weight: 600, toneNames: ["Day shift", "Work lamp"], tones: [
    p("#c4d3dc #d8e3e9 #eef3f5 #ffffff #a9bcc8 #c98a4b #9c6431 #6d421d #d93a26 #f3b61f #1e5f86 #14303f", "#ffffff #15303d #4f6571 #d3dfe5 #eaf1f4 #1b4a63 #f2f9fc #1b4a63 #ffffff #b5331a"),
    p("#182028 #26323d #3c4c59 #ffd27a #121920 #6a4420 #4c2e13 #2b1908 #ff5a3c #ffc83a #54b0dc #f3f7fa", "#ffffff #1a242d #55626d #d7dde2 #edf1f3 #182028 #f5f8fa #26323d #ffffff #a8370f")] },
};
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How well two colours stand apart, from 1 (the same) to 21. */
export const apart = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** The main button on the drawing: the page's own button colour, or a light one where the sky is as dark as that button. */
export const skyButton = (c: P): { fill: string; ink: string } => {
  const seen = (x: string) => Math.min(apart(x, c.sky1), apart(x, c.sky2));
  if (seen(c.btn) >= 3) return { fill: c.btn, ink: c.btnink };
  if (seen(c.band) >= 3) return { fill: c.band, ink: c.bandink };
  return { fill: c.hi, ink: c.btn };
};
/** All colours and the lettering of a page as CSS variables. The clinic's own choices replace the design's. */
export const vars = (w: WorldId, tone: 0 | 1, own?: Pick<Site, "letters" | "paint">): Record<string, string | number> => {
  const l = own?.letters ? LETTER[own.letters] : null, c = own?.paint ? PAINT[own.paint] : null;
  const { name: _n, ...paint } = c ?? { name: "" };
  const all = { ...WORLD[w].tones[tone], ...paint } as P, sky = skyButton(all);
  return { "--hbtn": sky.fill, "--hbtnink": sky.ink, ...Object.fromEntries(Object.entries(all).map(([k, v]) => [`--${k}`, v])), "--night": tone ? 0.75 : 0.15, "--disp": l?.css ?? WORLD[w].font, "--dw": l?.weight ?? WORLD[w].weight };
};
