#!/usr/bin/env python3
"""Makes the light copies of the lettering. Run by hand from clinics/ after a change of fonts or of the sample texts:
     node --experimental-strip-types scripts/letters-words.mts && python3 scripts/letters.py
   (needs: pip install fonttools brotli uharfbuzz). The site only uses what it writes: src/app/letters/light/ and public/front/fonts/.

   1. Every face keeps every letter and every joined form. Only the Windows pixel instructions go, which phones never read and which were half of each file.
   2. The rupee sign moves into the Latin file, so that one sign no longer fetches a second file.
   3. "Labels" and "Show" faces hold only the exact forms of words that never change: the language buttons, and the made-up samples on our own front.
      tests/letters.test.ts stops a release where those words changed and this was not run again.
"""
import glob, json, os, re, subprocess, sys
from io import BytesIO
import uharfbuzz as hb
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.varLib import instancer

OUT, FRONT = "src/app/letters/light", "public/front/fonts"
FS, FV = "node_modules/@fontsource", "node_modules/@fontsource-variable"
RUPEE = 0x20B9
# The full files of the front's own faces, as they were before this script. Kept outside the site.
FULL = "src/app/letters/full"

def light(f):
    """No instructions, and a word to Windows to smooth the edges instead."""
    had = "fpgm" in f or "cvt " in f
    for t in ("fpgm", "prep", "cvt ", "hdmx", "VDMX", "LTSH", "DSIG"):
        if t in f: del f[t]
    for n in f["glyf"].keys(): f["glyf"][n].removeHinting()
    if had:
        f["prep"] = p = newTable("prep"); p.program = Program(); p.program.fromAssembly(["PUSHW[]", "511", "SCANCTRL[]", "PUSHB[]", "4", "SCANTYPE[]"])
        f["gasp"] = g = newTable("gasp"); g.gaspRange = {0xFFFF: 15}; g.version = 1
    return f
def same(a, b):
    """Every letter, every outline and every joining rule as before."""
    assert a.getBestCmap() == b.getBestCmap() and a.getGlyphOrder() == b.getGlyphOrder()
    for t in ("GSUB", "GPOS", "GDEF", "hmtx", "gvar", "fvar"):
        if t in a: assert a.getTableData(t) == b.getTableData(t), t
    for n in a.getGlyphOrder():
        x, y = a["glyf"][n], b["glyf"][n]
        assert x.getCoordinates(a["glyf"]) == y.getCoordinates(b["glyf"]), n
def raw(f, flavor=None):
    f.flavor = flavor; f.recalcTimestamp = False; o = BytesIO(); f.save(o); return o.getvalue()
def put(f, path):
    f.flavor = "woff2"; f.recalcTimestamp = False; f.save(path); return os.path.getsize(path)
def only(f, codes=(), gids=(), closure=True):
    o = subset.Options(); o.layout_features = ["*"]; o.layout_closure = closure; o.notdef_outline = True; o.hinting = False; o.glyph_names = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.legacy_kern = False
    s = subset.Subsetter(o); s.populate(unicodes=codes, glyphs=gids); s.subset(f); return f

def shape(font, text, lang, var=None):
    """What the text looks like: which outlines, and where."""
    face = hb.Face(font); h = hb.Font(face)
    if var: h.set_variations(var)
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); b.language = lang
    hb.shape(h, b); out, pen = [], []
    for i, p in zip(b.glyph_infos, b.glyph_positions): out.append((i.codepoint, p.x_advance, p.x_offset, p.y_offset))
    return out
def passed(font, text, lang, var=None):
    """Every form a word goes through on the way to its last one: the joining rules need those too."""
    h = hb.Font(hb.Face(font)); got = set()
    if var: h.set_variations(var)
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); b.language = lang
    b.set_message_func(lambda m: got.update(i.codepoint for i in b.glyph_infos) if "GSUB" in m or "lookup" in m else None)
    hb.shape(h, b); return got | {i.codepoint for i in b.glyph_infos}
def draw(font, text, lang, var=None):
    face = hb.Face(font); h = hb.Font(face)
    if var: h.set_variations(var)
    res = []
    for g, *at in shape(font, text, lang, var):
        d = []; fn = hb.DrawFuncs()
        fn.set_move_to_func(lambda x, y, c: c.append(("M", x, y))); fn.set_line_to_func(lambda x, y, c: c.append(("L", x, y)))
        fn.set_quadratic_to_func(lambda a, b, x, y, c: c.append(("Q", a, b, x, y))); fn.set_cubic_to_func(lambda a, b, e, f, x, y, c: c.append(("C", a, b, e, f, x, y))); fn.set_close_path_func(lambda c: c.append(("Z",)))
        h.draw_glyph(g, fn, d); res.append((at, d))
    return res
def exact(src, words, path, var=None):
    """Only the forms these words need. Checked word by word against the full file."""
    f = light(TTFont(src)); order = f.getGlyphOrder(); full = raw(f); gids, codes = set(), set()
    for text, lang in words:
        codes |= {ord(c) for c in text}
        gids |= {order[g] for g in passed(full, text, lang, var) if g < len(order)}
    have = set(f.getBestCmap()); codes &= have
    small = only(TTFont(BytesIO(full)), codes, gids, closure=False); n = put(small, path); ready = raw(TTFont(path))
    for text, lang in words:
        for bit in re.findall(r"[\u0900-\u097F\u200c\u200d]+", text):
            assert draw(full, bit, lang, var) == draw(ready, bit, lang, var), (path, bit)
    return n, codes
rng = lambda codes: ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs(codes))
def runs(codes):
    l = sorted(codes); i = 0
    while i < len(l):
        j = i
        while j + 1 < len(l) and l[j + 1] == l[j] + 1: j += 1
        yield l[i], l[j]; i = j + 1

def faces(css):
    for m in re.finditer(r"@font-face\s*\{(.*?)\}", open(css).read(), re.S):
        d = dict(re.findall(r"([\w-]+):\s*([^;]+);", m[1] + ";")); yield {k: v.strip() for k, v in d.items()}
def less(ur, code):
    out = []
    for p in [x.strip()[2:] for x in ur.split(",")]:
        a, _, b = p.partition("-"); a = int(a, 16); b = int(b, 16) if b else a
        for x, y in ([(a, b)] if not a <= code <= b else [(a, code - 1), (code + 1, b)]):
            if x <= y: out.append(f"U+{x:X}" if x == y else f"U+{x:X}-{y:X}")
    return ", ".join(out)
total = [0, 0]
def family(css, own={}):
    rows = list(faces(css)); base = os.path.dirname(css); out = []; var = any("variations" in r["src"] for r in rows)
    file = lambda r: os.path.join(base, re.search(r"url\(\./(.*?)\)", r["src"])[1])
    # The face as the browser picks it today: the last one in the list that has the sign. Palanquin Dark has none, so the next font in line draws it, as now.
    ext = next((r for r in reversed(rows) if RUPEE in TTFont(file(r)).getBestCmap()), None)
    for r in rows:
        src = file(r); name = os.path.basename(src); src = own.get(name, src); was = TTFont(src); f = light(TTFont(src)); same(was, f)
        kind = re.search(r"-(devanagari|latin-ext|latin|extra|vietnamese|greek-ext|greek)-", name)[1]; ur = r["unicode-range"] if name not in own else own["range:" + name]
        # Eczar says that it has letters which are in none of its files: those are left to the next font, as now.
        if kind == "latin" and ext and not var:
            one = only(light(TTFont(file(ext))), [RUPEE]); a, b = "/tmp/a.ttf", "/tmp/b.ttf"; open(a, "wb").write(raw(f)); open(b, "wb").write(raw(one))
            g = Merger().merge([a, b]); assert RUPEE in g.getBestCmap()
            for c, n in f.getBestCmap().items(): assert g["hmtx"][g.getBestCmap()[c]] == f["hmtx"][n], c
            f = g; ur += ", U+20B9"
        else: ur = less(ur, RUPEE)
        to = f"{OUT}/{name.replace('-normal', '')}"; n = put(f, to); total[0] += os.path.getsize(src); total[1] += n
        row = lambda url, u: f"@font-face{{font-family:{r['font-family']};font-style:normal;font-display:swap;font-weight:{r['font-weight']};src:url(./light/{url}) format('woff2');unicode-range:{u.replace(' ', '')}}}"
        out.append(row(os.path.basename(to), ur))
        if kind == "latin" and ext and var:
            one = f"{OUT}/{name.replace('-normal', '').replace('latin', 'rupee')}"; put(only(light(TTFont(file(ext))), [RUPEE]), one); out.append(row(os.path.basename(one), "U+20B9"))
    return out

def main():
    words = json.load(open("src/app/letters/words.json")); os.makedirs(OUT, exist_ok=True)
    for p in glob.glob(f"{OUT}/*"): os.remove(p)
    text = lambda l: [(x["t"], x["l"]) for x in l]
    base = [x for css in [f"{FS}/hind/{w}.css" for w in (400, 500, 600, 700)] + [f"{FS}/khand/{w}.css" for w in (500, 600, 700)] for x in family(css)]
    for w in (600, 700):
        n, codes = exact(f"{FS}/hind/files/hind-devanagari-{w}-normal.woff2", text(words["labels"]), f"{OUT}/hind-labels-{w}.woff2"); print("labels", w, n)
        base.append(f"@font-face{{font-family:'Hind Labels';font-style:normal;font-display:swap;font-weight:{w};src:url(./light/hind-labels-{w}.woff2) format('woff2');unicode-range:{rng(c for c in codes if c >= 0x900).replace(' ', '')}}}")
    EC, YA = "U+900-94D, U+94F-977, U+979-97F, U+200C-200D, U+25CC, U+A8FB", "U+2BC, U+901-90D, U+90F-911, U+913-928, U+92A-933, U+935-939, U+93C-949, U+94B-94D, U+950, U+958-95E, U+960-970, U+972, U+200B-200D, U+20A8, U+25CC"
    own = {"eczar-devanagari-wght-normal.woff2": "src/app/letters/eczar-devanagari.woff2", "range:eczar-devanagari-wght-normal.woff2": EC, "yatra-one-devanagari-400-normal.woff2": "src/app/letters/yatra-devanagari.woff2", "range:yatra-one-devanagari-400-normal.woff2": YA}
    heads = [x for css in [f"{FV}/eczar/index.css", f"{FV}/baloo-2/index.css"] + [f"{FS}/{x}.css" for x in ("rozha-one/index", "gotu/index", "palanquin-dark/600", "kalam/700", "modak/400", "tillana/700", "yatra-one/index")] for x in family(css, own)]
    note = "/* Written by scripts/letters.py. Change nothing here by hand. */\n"
    open("src/app/letters/base.css", "w").write(note + "\n".join(base) + "\n"); open("src/app/letters/heads.css", "w").write(note + "\n".join(heads) + "\n")
    print("full", total[0], "light", total[1])
    # The front's own faces: the same letters, with the range of widths and weights that the styles use.
    css = []
    mona = lambda: TTFont(f"{FULL}/mona-latin.woff2"); lim = {"wght": (400, 720), "wdth": (100, 120)}
    n = put(instancer.instantiateVariableFont(mona(), lim), f"{FRONT}/mona.woff2"); ready = raw(instancer.instantiateVariableFont(TTFont(f"{FULL}/mona-latin-ext.woff2"), lim)); e = lambda: TTFont(BytesIO(ready))
    print("mona", n, "ext", put(only(e(), [c for c in e().getBestCmap() if c != RUPEE]), f"{FRONT}/mona-ext.woff2"), "rupee", put(only(e(), [RUPEE]), f"{FRONT}/mona-rupee.woff2"))
    print("noto", put(instancer.instantiateVariableFont(TTFont(f"{FULL}/noto-deva.woff2"), {"wght": (400, 700)}), f"{FRONT}/noto.woff2"))
    for a, b in (("instrument-italic", "serif"), ("ibm-plex-mono-latin-400-normal", "mono-400"), ("ibm-plex-mono-latin-500-normal", "mono-500")):
        w, f = TTFont(f"{FULL}/{a}.woff2"), light(TTFont(f"{FULL}/{a}.woff2")); same(w, f); print(b, put(f, f"{FRONT}/{b}.woff2"))
    show = [note]
    HIND = lambda w: f"{FS}/hind/files/hind-devanagari-{w}-normal.woff2"
    SRC = {"Eczar Variable": ("src/app/letters/eczar-devanagari.woff2", "400 800", {"wght": 650}), "Baloo 2 Variable": (f"{FV}/baloo-2/files/baloo-2-devanagari-wght-normal.woff2", "400 800", {"wght": 700}), "Rozha One": (f"{FS}/rozha-one/files/rozha-one-devanagari-400-normal.woff2", "400", None), "Gotu": (f"{FS}/gotu/files/gotu-devanagari-400-normal.woff2", "400", None), "Khand": (f"{FS}/khand/files/khand-devanagari-600-normal.woff2", "600", None), "Palanquin Dark": (f"{FS}/palanquin-dark/files/palanquin-dark-devanagari-600-normal.woff2", "600", None), "Kalam": (f"{FS}/kalam/files/kalam-devanagari-700-normal.woff2", "700", None), "Modak": (f"{FS}/modak/files/modak-devanagari-400-normal.woff2", "400", None), "Tillana": (f"{FS}/tillana/files/tillana-devanagari-700-normal.woff2", "700", None), "Yatra One": ("src/app/letters/yatra-devanagari.woff2", "400", None)}
    jobs = [(f"{k} Show", *SRC[k], v) for k, v in words["show"].items() if k in SRC] + [("Hind Show", HIND(w), str(w), None, words["show"][f"Hind {w}"]) for w in (400, 600)] + [("Noto Show", f"{FRONT}/noto.woff2", "400 700", {"wght": 640}, words["show"]["Noto"])]
    for name, src, weight, var, l in jobs:
        slug = f"show-{name.lower().replace(' show', '').replace(' variable', '').replace(' ', '-')}{'-' + weight if name == 'Hind Show' else ''}"; n, codes = exact(src, text(l), f"{FRONT}/{slug}.woff2", var); print(slug, n, len(l))
        show.append(f"@font-face{{font-family:\"{name}\";font-style:normal;font-display:swap;font-weight:{weight};src:url(/front/fonts/{slug}.woff2) format('woff2');unicode-range:{rng(c for c in codes if c >= 0x900 and c != RUPEE).replace(' ', '')}}}")
    open("src/front/show.css", "w").write("\n".join(show) + "\n")
main()
