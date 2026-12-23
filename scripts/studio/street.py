"""The street behind the example clinic site: a row of shops in Navi Mumbai, drawn in code.

Two layers, so the far one can drift a little slower than the near one while the site opens out.
Both use a 1600 x 900 box that is cropped from the sides on narrow screens; the pavement is at y = 812.
"""
from __future__ import annotations

GROUND = 812

SKY, FAR, FAR2, WALL, WALL2, SHADE = "#eaf6f1", "#d5ebe3", "#c5e2d9", "#b3d6cc", "#a3cabf", "#8fbbaf"
TEAL, TEAL_D, GLASS, CREAM = "#0b5d63", "#07444a", "#d9f0ea", "#fbfdfc"
MARIGOLD, MARIGOLD_D = "#f7a23b", "#e27d1c"


def r(x, y, w, h, fill, rx=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"' + (f' rx="{rx}"' if rx else "") + (f" {extra}" if extra else "") + "/>"


def far() -> str:
    out = []
    # Towers, each with a grid of windows drawn as one dashed line per column.
    towers = [(20, 430, 96), (128, 372, 74), (214, 470, 120), (352, 404, 82), (452, 340, 92), (560, 452, 118), (694, 388, 78),
              (790, 330, 98), (906, 440, 112), (1034, 366, 84), (1134, 420, 104), (1256, 312, 90), (1362, 402, 108), (1488, 356, 96)]
    for i, (x, y, w) in enumerate(towers):
        y += 96
        c = FAR if i % 2 else FAR2
        out.append(r(x, y, w, GROUND - y, c, 3))
        if i % 3 == 0:
            out.append(r(x + w * .3, y - 22, w * .28, 24, c, 2))
        n = 4 if w > 90 else 3
        for k in range(n):
            cx = round(x + w * (k + .75) / (n + .5), 1)
            out.append(f'<path d="M{cx} {y + 26}V{GROUND - 210}" stroke="{SKY}" stroke-width="9" stroke-dasharray="13 15" opacity=".75"/>')
    return f'<svg class="xp-far" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">{"".join(out)}</svg>'


def shop(x, w, top, sign, wall, shutter=True):
    """A closed neighbour: wall, signboard, rolling shutter."""
    o = [r(x, top, w, GROUND - top, wall), r(x + 12, top + 26, w - 24, 44, sign, 4)]
    if shutter:
        o.append(r(x + 22, top + 92, w - 44, GROUND - top - 92, SHADE, 3))
        o.append(f'<path d="M{x + 22} {top + 104}H{x + w - 22}" stroke="{wall}" stroke-width="2"/>')
        for yy in range(int(top) + 116, GROUND - 6, 13):
            o.append(f'<path d="M{x + 22} {yy}H{x + w - 22}" stroke="{wall}" stroke-width="2" opacity=".7"/>')
    return "".join(o)


def tree(x, s=1.0):
    y = GROUND
    return (f'<path d="M{x} {y}V{y - 150 * s}M{x} {y - 78 * s}l{30 * s} {-42 * s}M{x} {y - 96 * s}l{-26 * s} {-36 * s}" stroke="#4d8176" stroke-width="{9 * s}" fill="none" stroke-linecap="round"/>'
            f'<circle cx="{x}" cy="{y - 210 * s}" r="{66 * s}" fill="#5f9d8d"/><circle cx="{x + 52 * s}" cy="{y - 164 * s}" r="{46 * s}" fill="#6fae9d"/><circle cx="{x - 50 * s}" cy="{y - 160 * s}" r="{44 * s}" fill="#558f80"/>')


def pot(x, h=46):
    y = GROUND
    leaves = "".join(f'<path d="M{x} {y - 28}q{dx} {-h * .6} {dx * 1.7} {-h}" stroke="{c}" stroke-width="7" fill="none" stroke-linecap="round"/>'
                     for dx, c in ((-14, "#3d7f6d"), (-5, "#5f9d8d"), (6, "#3d7f6d"), (15, "#5f9d8d")))
    return leaves + f'<path d="M{x - 18} {y - 32}h36l-5 32h-26z" fill="#c96f3f"/><path d="M{x - 21} {y - 36}h42v9h-42z" fill="#d98553"/>'


def garland(x1, x2, y, n=5):
    """A marigold toran over the door."""
    o, step = [], (x2 - x1) / n
    for i in range(n):
        a = x1 + i * step
        pts = 7
        for k in range(pts):
            t = k / (pts - 1)
            o.append(f'<circle cx="{a + step * t:.1f}" cy="{y + 4 * 13 * t * (1 - t):.1f}" r="4.6" fill="{MARIGOLD if k % 2 else MARIGOLD_D}"/>')
    for i in range(n + 1):
        a = x1 + i * step
        o.append(f'<path d="M{a:.1f} {y + 5}q-6 9 0 20q6 -11 0 -20z" fill="#3d7f6d"/>')
    return "".join(o)


def clinic(x):
    """The clinic: the one shop on the street with its lights on. 470 wide."""
    top, w = 556, 470
    o = [r(x, top, w, GROUND - top, CREAM), r(x, top - 12, w, 14, "#dfeee9")]
    # Signboard
    o.append(r(x + 16, top + 16, w - 32, 62, TEAL, 6))
    o.append(r(x + 30, top + 28, 38, 38, "#fff", 8) + r(x + 45, top + 34, 8, 26, TEAL) + r(x + 36, top + 43, 26, 8, TEAL))
    o.append(f'<text x="{x + 84}" y="{top + 56}" fill="#fff" font-size="27" font-weight="640" style="font-stretch:112%;letter-spacing:-.02em">Sample Family Clinic</text>')
    # Window: the rate board inside is the same list as the card
    o.append(r(x + 28, top + 112, 228, 104, GLASS, 4, f'stroke="{TEAL_D}" stroke-width="5"'))
    o.append(r(x + 48, top + 134, 82, 66, "#fff", 3))
    for i in range(4):
        o.append(r(x + 55, top + 142 + i * 14, 38 - (i % 2) * 8, 5, "#9ab8b1", 2) + r(x + 108, top + 142 + i * 14, 15, 5, TEAL, 2))
    # A person at the desk
    o.append(f'<circle cx="{x + 196}" cy="{top + 154}" r="15" fill="#8a5a3c"/><path d="M{x + 180} {top + 152}a16 17 0 0 1 32 0q-6 -8 -16 -8t-16 8z" fill="#20312e"/>'
             f'<path d="M{x + 164} {top + 214}v-14a32 28 0 0 1 64 0v14z" fill="{TEAL}"/><path d="M{x + 189} {top + 172}l7 12l7 -12z" fill="#fff"/>')
    o.append(r(x + 142, top + 196, 112, 18, "#7fb3a7", 2))
    # Striped awning over the window
    ax, ay, n, sw = x + 16, top + 88, 9, 28
    for i in range(n):
        o.append(f'<path d="M{ax + i * sw} {ay}h{sw}v20a{sw / 2} {sw / 2} 0 0 1 -{sw} 0z" fill="{TEAL if i % 2 else "#e6f4ef"}"/>')
    # Door, open, with the garland
    dx = x + 296
    o.append(r(dx - 8, top + 92, 156, GROUND - top - 92, TEAL_D, 4) + r(dx, top + 100, 140, GROUND - top - 100, "#fff3dc"))
    o.append(f'<path d="M{dx} {top + 100}h44v{GROUND - top - 100}h-44z" fill="{GLASS}" opacity=".9"/><path d="M{dx + 44} {top + 100}v{GROUND - top - 100}" stroke="{TEAL_D}" stroke-width="4"/>')
    o.append(r(dx + 34, top + 178, 5, 26, TEAL_D, 2))
    o.append(r(dx + 64, top + 168, 58, 9, "#9ab8b1", 3) + r(dx + 64, top + 146, 58, 22, "#b9d6cf", 4) + r(dx + 68, top + 177, 5, 79, "#9ab8b1") + r(dx + 113, top + 177, 5, 79, "#9ab8b1"))
    o.append(garland(dx, dx + 140, top + 102))
    o.append(r(x, GROUND - 10, w, 10, "#cfe3dd"))
    return "".join(o)


def scooter(x):
    y = GROUND + 22
    return (f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="{x}" cy="{y - 17}" r="16" fill="#20312e"/><circle cx="{x}" cy="{y - 17}" r="7" fill="#b7cfc8"/>'
            f'<circle cx="{x + 104}" cy="{y - 17}" r="16" fill="#20312e"/><circle cx="{x + 104}" cy="{y - 17}" r="7" fill="#b7cfc8"/>'
            f'<path d="M{x - 24} {y - 26}q2 -36 38 -36h30q4 30 34 30h6l-14 -62" stroke="{MARIGOLD}" stroke-width="15"/>'
            f'<path d="M{x - 14} {y - 72}h48" stroke="#20312e" stroke-width="11"/><path d="M{x + 82} {y - 98}l-18 -6" stroke="#20312e" stroke-width="7"/><circle cx="{x + 92}" cy="{y - 84}" r="6" fill="#fff3dc"/></g>')


def near() -> str:
    o = [shop(-10, 156, 604, "#7fb0a4", WALL2), clinic(146),
         shop(616, 190, 590, "#86b7ab", WALL), shop(806, 214, 622, "#7fb0a4", WALL2), shop(1020, 184, 596, "#86b7ab", WALL),
         shop(1204, 222, 616, "#7fb0a4", WALL2), shop(1426, 190, 586, "#86b7ab", WALL)]
    o.append(pot(418, 50) + pot(600, 62))
    o.append(tree(812, .92) + tree(1500, 1.05))
    o.append(r(-10, GROUND, 1620, 18, "#dcebe6") + r(-10, GROUND + 18, 1620, 90, "#0f4a4d"))
    o.append(f'<path d="M-10 {GROUND + 58}H1610" stroke="#3b7474" stroke-width="5" stroke-dasharray="58 44"/>')
    o.append(scooter(662))
    return f'<svg class="xp-near" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">{"".join(o)}</svg>'


STREET = far() + near()

if __name__ == "__main__":
    print(len(STREET))
