#!/usr/bin/env python3
"""Builds the Proveo Studio static site (studio.proveo.in) into studio/.

Plain HTML, CSS and one small script (studio/assets/motion.js), so the host needs no build step.
Edit the page bodies below, run `python3 scripts/studio/build.py` from the repo root, and commit
the generated files in studio/.
"""
from __future__ import annotations

import base64
import hashlib
import html
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import quote

from street import STREET

ROOT = Path(__file__).resolve().parents[2] / "studio"
SITE = "https://studio.proveo.in"
EMAIL = "support@proveo.in"
UPDATED = "22 December 2026"
PRACTICE = "https://interview.proveo.in"  # the interview site
API = f"{PRACTICE}/api/studio-enquiry"  # saves the enquiry and emails it to support@proveo.in


def asset(path: str) -> str:
    """An asset URL that changes whenever the file does, so browsers can keep each version for a year."""
    return f"/assets/{path}?v={hashlib.sha256((ROOT / 'assets' / path).read_bytes()).hexdigest()[:10]}"


NEEDS = ["Clinic page", "Website", "Web app", "Payments", "Not sure yet"]
NEED_FOR = {"Clinic page enquiry": "Clinic page", "Website enquiry": "Website", "Web app enquiry": "Web app", "Payment setup enquiry": "Payments"}


def enquire(need: str = "", about: str = "") -> str:
    """Link to the enquiry form, with a service already ticked and an optional first line for the message."""
    q = []
    if need:
        q.append(f"need={quote(need)}")
    if about:
        q.append(f"about={quote(about)}")
    return "/enquire" + ("?" + "&amp;".join(q) if q else "")


def mailto(subject: str, body: str = "") -> str:
    q = f"subject={quote(subject)}"
    if body:
        q += f"&body={quote(body)}"
    return f"mailto:{EMAIL}?{q}"


RING = (
    '<svg class="ring-o" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14.5" fill="none" stroke-width="7"/>'
    '<circle cx="20" cy="20" r="14.5" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="68 91" transform="rotate(-90 20 20)"/></svg>'
)
ARROW = '<span class="arrow" aria-hidden="true">&rarr;</span>'
GO = '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'

NAV = [
    ("/clinics", "Clinic pages"),
    ("/websites", "Websites"),
    ("/web-apps", "Web apps"),
    ("/payments", "Payments"),
]
STAGE_PAGES = {"/", "/clinics", "/websites", "/web-apps", "/payments"}


def header(current: str) -> str:
    links = "".join(
        f'<a href="{h}"{" aria-current=\"page\"" if h == current else ""}>{t}</a>' for h, t in NAV
    )
    solid = "" if current in STAGE_PAGES else " solid"
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="site-header{solid}">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="Proveo Studio home">
      <span class="wordmark" aria-hidden="true">prove{RING}</span><span class="studio-tag">Studio</span>
    </a>
    <nav class="nav" aria-label="Main">{links}<span class="nav-line" aria-hidden="true"></span></nav>
    <div class="cta-wrap">
      <a class="btn btn-primary" href="/enquire" data-magnet>Start a project</a>
      <details class="menu">
        <summary aria-label="Open menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></summary>
        <div class="panel">
          <a href="/"{' aria-current="page"' if current == '/' else ''}>Home</a>
          {links}
          <a class="btn btn-primary" href="/enquire">Start a project</a>
        </div>
      </details>
    </div>
  </div>
</header>"""


FOOTER = f"""<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <div>
        <a class="brand" href="/" aria-label="Proveo Studio home"><span class="wordmark" aria-hidden="true">prove{RING}</span><span class="studio-tag">Studio</span></a>
        <p style="margin-top:16px;max-width:30rem">Websites, web apps and payment setup for small businesses, from the team behind Proveo.</p>
        <p style="margin-top:14px"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
      </div>
      <nav aria-label="Services">
        <h2>Services</h2>
        <ul>
          <li><a href="/clinics">Clinic compliance pages</a></li>
          <li><a href="/clinics/sample">Sample clinic page</a></li>
          <li><a href="/websites">Business websites</a></li>
          <li><a href="/web-apps">Web apps and SaaS</a></li>
          <li><a href="/payments">Razorpay payment setup</a></li>
        </ul>
      </nav>
      <nav aria-label="Guides">
        <h2>Guides</h2>
        <ul>
          <li><a href="/clinics/maharashtra-bill">Maharashtra clinic bill explained</a></li>
          <li><a href="/get-found-on-google">Get found on Google</a></li>
        </ul>
      </nav>
      <nav aria-label="Proveo">
        <h2>Proveo</h2>
        <ul>
          <li><a href="{PRACTICE}">Interview practice by Proveo</a></li>
          <li><a href="/enquire">Send an enquiry</a></li>
          <li><a href="/privacy">Privacy</a></li>
        </ul>
      </nav>
    </div>
    <div class="foot-base">
      <span>&copy; <span data-year>{date.today().year}</span> Proveo Studio, a service of Proveo.</span>
    </div>
  </div>
</footer>"""

WAVE_SVG = '<svg class="wave-top" data-wave viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="wv-back"/><path class="wv-front"/></svg>'


def closing(subject: str, heading: str, text: str, after_alt: bool = False) -> str:
    return f"""<section class="closing{' after-alt' if after_alt else ''}" id="contact" aria-labelledby="contact-h">
  {WAVE_SVG}
  <div class="glow" aria-hidden="true"></div>
  <div class="wrap" style="position:relative;z-index:1">
    <p class="label" data-reveal>Start a project</p>
    <h2 id="contact-h" data-reveal style="--d:60ms">{heading}</h2>
    <p class="lead" data-reveal style="--d:120ms">{text}</p>
    <a class="mail-big" href="{mailto(subject)}" data-reveal style="--d:180ms">{EMAIL} {ARROW}</a>
    <div class="actions" data-reveal style="--d:240ms">
      <a class="btn btn-light" href="{enquire(NEED_FOR.get(subject, ''))}" data-magnet>Send an enquiry {ARROW}</a>
      <button class="copy" type="button" data-copy="{EMAIL}">Copy address</button>
    </div>
  </div>
</section>"""


# Before the first paint: make room for the hero that opens out on the home page (class xp, not for people
# who ask for reduced motion, nor on very small phones, where the card fills the screen); cover the page if it opens under a liquid wipe, or hide the stage content if
# the panel is about to sweep across from the last page (large screens only).
HEAD_JS = (
    "try{var r=matchMedia('(prefers-reduced-motion: reduce)').matches,d=document.documentElement,"
    "w=sessionStorage.getItem('studio-wipe'),s=sessionStorage.getItem('studio-sweep');"
    "if(!r&&Math.max(screen.width,screen.height)>=660)d.classList.add('xp');"
    "if(!r&&w&&Date.now()-+w<4000)d.classList.add('wiping');"
    "if(!r&&s&&matchMedia('(min-width: 1024px)').matches&&Date.now()-JSON.parse(s).at<4000)d.classList.add('sweeping')"
    "}catch(e){}"
)
HEAD_SCRIPT = f"<script>{HEAD_JS}</script>"


def page(path: str, title: str, description: str, body: str, current: str = "", extra_head: str = "",
         jsonld: list | None = None, full_title: bool = False, cta_subject: str = "Enquiry from studio.proveo.in") -> None:
    url = SITE + ("" if path == "/" else path)
    t = title if full_title else f"{title} | Proveo Studio"
    assert len(t) <= 60, f"{path}: title is {len(t)} characters, search results cut it at about 60"
    assert len(description) <= 160, f"{path}: description is {len(description)} characters, keep it to 160"
    # The questions on the page also go into its structured data, taken from the page itself so the two always match.
    qa = re.findall(r"<summary>(.*?)</summary><div><p>(.*?)</p></div>", body, re.S)
    items = list(jsonld or [])
    if qa:
        plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
        items.append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in qa]})
    ld = '\n<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": items}, ensure_ascii=False).replace("</", "<\\/") + "</script>" if items else ""
    body_class = "home" if path == "/" else ("staged" if path in STAGE_PAGES else "inner")
    mcta = "" if path in ("/enquire", "/404") else f'<div class="mcta" inert><a class="btn btn-primary" href="{enquire(NEED_FOR.get(cta_subject, ""))}">Send an enquiry</a></div>'
    doc = f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(t)}</title>
<meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#07090e">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/mona-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/instrument-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{asset('site.css')}">
{HEAD_SCRIPT}
<script src="{asset('motion.js')}" defer></script>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Proveo Studio">
<meta property="og:title" content="{html.escape(t)}">
<meta property="og:description" content="{html.escape(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">{extra_head}{ld}
</head>
<body class="{body_class}">
{header(current)}
<main id="main">
{body}
</main>
{FOOTER}
{mcta}
</body>
</html>
"""
    out = ROOT / ("index.html" if path == "/" else path.strip("/") + ".html")
    if path == "/404":
        out = ROOT / "404.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding="utf-8")


def stage(side: str, label: str, art: str, panel: str, note: str = "", scene: str = "") -> str:
    """The V2 liquid stage: a green panel with a moving edge on one side, the words on the other.
    side is where the panel sits on large screens. Moving between pages whose panels sit on opposite
    sides sweeps the panel across. scene is what the panel's card opens out into (home page only)."""
    panel_lx = "117.39%" if side == "right" else "0%"
    art_lx = "0%" if side == "right" else "85.19%"
    note_html = f'<p class="panel-note fade" style="--d:1000ms">{note}</p>' if note else ""
    return f"""<section class="stage" data-side="{side}" data-holo-zone aria-label="{label}">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="lq-back"/><path class="lq-front"/>
  </svg>
  <div class="st-art" style="--lx:{art_lx}">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="st-art-in">{art}</div>
  </div>
  <div class="st-panel" style="--lx:{panel_lx}">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    {scene}<div class="st-panel-in">{panel}{note_html}</div>
  </div>
</section>"""


def lines(*parts: str, start: int = 120, step: int = 110) -> str:
    return "".join(f'<span class="line"><span style="--d:{start + i * step}ms">{p}</span></span>' for i, p in enumerate(parts))


def it(word: str) -> str:
    """An accent word in the serif italic."""
    return f'<em class="it">{word}</em>'


TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3 3 7-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def stamp(top: str, mid: str, bottom: str, cls: str = "") -> str:
    return f'<span class="stamp {cls}" aria-hidden="true"><span>{top}</span><b>{mid}</b><span>{bottom}</span></span>'


# ================================================================ Home
RATES = {
    "en": [("General consultation", "400"), ("Follow-up within 7 days", "200"), ("ECG", "300"), ("Blood sugar test", "80"), ("Medical certificate", "200")],
    "mr": [("सामान्य तपासणी", "400"), ("७ दिवसांतील पुन्हा तपासणी", "200"), ("ईसीजी", "300"), ("रक्तातील साखर तपासणी", "80"), ("वैद्यकीय प्रमाणपत्र", "200")],
    "hi": [("सामान्य परामर्श", "400"), ("7 दिनों में दोबारा परामर्श", "200"), ("ईसीजी", "300"), ("ब्लड शुगर जांच", "80"), ("मेडिकल सर्टिफिकेट", "200")],
}
PANES = "".join(
    f'<div class="rc-pane{" on" if i == 0 else ""}" data-pane lang="{k}">'
    + "".join(f'<div class="rc-row"><span>{n}</span><b>&#8377;{p}</b></div>' for n, p in v)
    + "</div>"
    for i, (k, v) in enumerate(RATES.items())
)

RATECARD = f"""<div class="ratecard" data-cycle role="group" aria-label="Example: a clinic rate list in three languages">
  <div class="rc-top">
    <span class="rc-clinic"><i aria-hidden="true"></i>Sample Family Clinic</span>
    <span class="rc-tabs" role="tablist" aria-label="Language">
      <button type="button" role="tab" data-tab aria-selected="true">EN</button>
      <button type="button" role="tab" data-tab aria-selected="false" lang="mr">मराठी</button>
      <button type="button" role="tab" data-tab aria-selected="false" lang="hi">हिंदी</button>
    </span>
  </div>
  <div class="rc-body">{PANES}</div>
  <div class="rc-foot"><span class="stampy" data-stamp>Updated today</span><span>Itemised bills on request</span></div>
</div>"""

LIVE_STEPS = ["Domain connected", "Rates in three languages", "Itemised-bill promise", "Privacy notice", "UPI checkout tested"]
LIVE = f"""<div class="live" data-live aria-hidden="true">
  <div class="live-top"><span class="live-tag">Live build</span><span class="live-dot">Example</span></div>
  <div class="live-mid">
    <svg class="lc-ring" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" class="lc-ring-off"/><circle cx="26" cy="26" r="22" class="lc-ring-on" transform="rotate(-90 26 26)"/></svg>
    <div><b data-pct>0%</b><span>Sample Family Clinic</span></div>
  </div>
  <ol>{"".join(f'<li data-step><i>{TICK}</i>{s}</li>' for s in LIVE_STEPS)}</ol>
  <p class="live-done">Live on the clinic's own domain</p>
</div>"""

PEEKS = """<div class="peek" aria-hidden="true">
  <div data-peek-pane="clinic"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Rates &middot; दरपत्रक &middot; दर सूची</div><div class="mrow"><span>General consultation</span><b>&#8377;400</b></div><div class="mrow"><span>ECG</span><b>&#8377;300</b></div><div class="mrow"><span>Blood sugar test</span><b>&#8377;80</b></div><span class="mbtn">Itemised bill on request</span></div></div>
  <div data-peek-pane="web"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Bright Minds Coaching</div><div class="mrow"><span>Class 10 &middot; Maths batch</span><span>Mon, Wed, Fri</span></div><div class="mrow"><span>Class 12 &middot; Science</span><span>Tue, Thu, Sat</span></div><div class="mrow"><span>Results 2026</span><span>See toppers</span></div><span class="mbtn">WhatsApp us</span></div></div>
  <div data-peek-pane="app"><div class="mini dark-mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Today</div><div class="mgrid"><span style="--h:40"></span><span style="--h:70"></span><span style="--h:55"></span></div><div class="mrow"><span>Bookings</span><b>18</b></div><div class="mrow"><span>Staff on shift</span><b>4</b></div></div></div>
  <div data-peek-pane="pay"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Pay securely</div><div class="pay"><span><b>UPI</b><span>Selected</span></span><span><b>Card</b><span></span></span><span><b>Netbanking</b><span></span></span></div><span class="mbtn">Continue</span></div></div>
</div>"""

STATS = [
    (3, "languages on every clinic rate list"),
    (7, "days to a one-page clinic site, once we have your rates"),
    (1, "working day to change a rate on your page"),
    (4, "services, run by one team"),
]
STATS_HTML = '<dl class="stats fade" style="--d:820ms">' + "".join(
    f'<div><dt class="sr">{n} {t}</dt><dd aria-hidden="true"><b data-count="{n}">{n}</b><span>{t}</span></dd></div>' for n, t in STATS
) + "</dl>"

HOME_ART = f"""<span class="kicker fade" style="--d:0ms"><span class="dot" aria-hidden="true"></span>Proveo Studio</span>
<h1 class="hero-title">{lines("We build the part", "of your business", f"people {it('see first.')}")}</h1>
<p class="hero-lead fade" style="--d:520ms">Websites, web apps and online payments for <b>clinics, coaching classes, shops and growing teams</b>. We design it, build it and keep it running, so you can get back to your work.</p>
<div class="actions fade" style="--d:640ms">
  <a class="btn btn-primary" href="/enquire" data-magnet>Start a project {ARROW}</a>
  <a class="btn btn-ghost" href="#fit">Find what fits you</a>
</div>
{STATS_HTML}"""

HOME_PANEL = f"""<div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo" data-holo>{RATECARD}</div><div class="xp-stamp">{stamp("Rates shown", "MH", "3 languages", "stamp-card")}</div></div>
  <div class="live-wrap">{LIVE}</div>
</div>"""

# The hero opens out as you scroll: the rate card stays where it is while the site it belongs to grows
# out from behind it until it fills the screen. The site's words follow the card's language.
SCENE_WORDS = [
    ("", "Family doctor in Vashi, open six days a week", "Mon to Sat, 10 am to 1 pm and 6 pm to 9 pm", "We do not charge more than these rates."),
    (' lang="mr"', "वाशीतील फॅमिली डॉक्टर, आठवड्याचे सहा दिवस", "सोम ते शनि, सकाळी १० ते १ आणि सायंकाळी ६ ते ९", "आम्ही या दरांपेक्षा जास्त शुल्क आकारत नाही."),
    (' lang="hi"', "वाशी में फैमिली डॉक्टर, हफ्ते में छह दिन", "सोम से शनि, सुबह 10 से 1 और शाम 6 से 9", "हम इन दरों से अधिक शुल्क नहीं लेते।"),
]
SCENE = f"""<div class="xp-back" aria-hidden="true"></div>
    <div class="xp-scene" aria-hidden="true">
      {STREET}
      <div class="xp-nav"><span class="rc-clinic"><i></i>Sample Family Clinic</span><span class="xp-links"><span>Rates</span><span>Timings</span><span>Your data</span><span>Contact</span></span></div>
      <div class="xp-copy">{"".join(f'<div data-pane{lang} class="xp-lang{" on" if i == 0 else ""}"><p class="xp-h">{h}</p><p class="xp-t">{t}</p><p class="xp-p">{p}</p></div>' for i, (lang, h, t, p) in enumerate(SCENE_WORDS))}</div>
    </div>
    <p class="xp-cap"><span>An example site for a made-up clinic.</span> <a href="/clinics/sample">See the full page {ARROW}</a></p>
    """

FIT = f"""<section class="fit-sec" id="fit" aria-labelledby="fit-h">
  <div class="wrap">
    <div class="fit-head">
      <div><p class="label" data-reveal>Not sure where to start?</p><h2 id="fit-h" data-reveal style="--d:80ms">Find what fits you, {it('in 30 seconds.')}</h2></div>
      <p data-reveal style="--d:140ms">Answer a few questions. We'll show where we would start, and you can send it to us in one email.</p>
    </div>
    <div class="fit" data-fit data-reveal style="--d:160ms">
      <div class="fit-qs">
        <p class="fit-q">What kind of business is it?</p>
        <div class="chips" role="group" aria-label="Kind of business">
          <button type="button" aria-pressed="false" data-kind="clinic">Clinic or lab</button>
          <button type="button" aria-pressed="false" data-kind="coaching">Coaching class</button>
          <button type="button" aria-pressed="false" data-kind="shop">Shop or restaurant</button>
          <button type="button" aria-pressed="false" data-kind="service">Salon or local service</button>
          <button type="button" aria-pressed="false" data-kind="startup">Startup or team</button>
        </div>
        <div class="yn"><span id="q-site">Do you already have a website?</span><span class="yn-b" role="group" aria-labelledby="q-site"><button type="button" aria-pressed="false" data-q="site" data-v="yes">Yes</button><button type="button" aria-pressed="false" data-q="site" data-v="no">No</button></span></div>
        <div class="yn"><span id="q-pay">Do you want customers to pay online?</span><span class="yn-b" role="group" aria-labelledby="q-pay"><button type="button" aria-pressed="false" data-q="pay" data-v="yes">Yes</button><button type="button" aria-pressed="false" data-q="pay" data-v="no">No</button></span></div>
        <div class="yn"><span id="q-log">Do staff or customers need their own logins?</span><span class="yn-b" role="group" aria-labelledby="q-log"><button type="button" aria-pressed="false" data-q="logins" data-v="yes">Yes</button><button type="button" aria-pressed="false" data-q="logins" data-v="no">No</button></span></div>
      </div>
      <div class="fit-box">
        <div data-fit-out aria-live="polite"></div>
        <a class="btn btn-light fit-mail" data-fit-mail hidden href="/enquire">Send these answers {ARROW}</a>
      </div>
    </div>
  </div>
</section>"""


def steps(items: list[tuple[str, str]]) -> str:
    return '<ol class="how-steps" data-progress>' + "".join(
        f'<li data-reveal style="--d:{i * 90}ms"><h3>{h}</h3><p>{p}</p></li>' for i, (h, p) in enumerate(items)
    ) + "</ol>"


HOW_TABS = [
    ("clinic", "Clinic page", [
        ("Send your rate list", "Email it to us, or a clear photo of the board in your waiting room."),
        ("Get a written quote", "You see the price, what's included and the date before any work starts."),
        ("Check the preview", "Your page on a private link, in Marathi, Hindi and English. Ask for changes."),
        ("Go live", "Your page goes live with a printed board. A rate change takes 1 working day."),
    ]),
    ("site", "Website", [
        ("Tell us about the business", "What you sell, who your customers are, and a site you like if you have one."),
        ("Get a written quote", "The price depends on the pages you need and whether your content is ready."),
        ("Check the preview", "We build on a private link. Check it on your phone and ask for changes."),
        ("Go live, then upkeep", "We put it on your domain. Monthly care is there if you want us to make changes."),
    ]),
    ("app", "Web app", [
        ("Agree the first version", "We list what it must do on day one, and leave the rest for later."),
        ("Get a written quote", "Price, scope and delivery date in writing before work starts."),
        ("Try each part", "You use every part on a private link as it's built, and tell us what to change."),
        ("Launch and support", "We put it live and can look after it monthly as you grow."),
    ]),
    ("pay", "Payments", [
        ("Open your Razorpay account", "You sign up on Razorpay's own site and finish their KYC, in your business's name."),
        ("We connect it", "Checkout, payment links or subscriptions, set up in Razorpay's test mode first."),
        ("Every flow tested", "Paid, failed and refunded payments are tried before anything goes live."),
        ("Switch to live", "Payments settle to your bank, and you can see each one in your Razorpay dashboard."),
    ]),
]
HOW = f"""<section class="how" aria-labelledby="how-h">
  <div class="wrap" data-tabs>
    <p class="label" data-reveal>How we work</p>
    <h2 id="how-h" data-reveal style="--d:80ms">From first email {it('to live site.')}</h2>
    <div class="tabs" role="tablist" aria-label="Kind of project" data-reveal style="--d:140ms">
      {"".join(f'<button type="button" role="tab" id="tab-{k}" aria-controls="pane-{k}" aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}">{t}</button>' for i, (k, t, _) in enumerate(HOW_TABS))}
      <span class="tab-line" aria-hidden="true"></span>
    </div>
    {"".join(f'<div class="tab-pane" role="tabpanel" id="pane-{k}" aria-labelledby="tab-{k}"{"" if i == 0 else " hidden"}>{steps(items)}</div>' for i, (k, _, items) in enumerate(HOW_TABS))}
  </div>
</section>"""

HOME = f"""<div class="expand" data-expand>
{stage("right", "Introduction", HOME_ART, HOME_PANEL, '<span class="xp-note">An example clinic page. Tap a language<span class="xp-only">, or scroll to open it</span><span class="xp-not"> to switch</span>.</span>', SCENE)}
</div>

<section class="statement" id="statement" aria-label="What we do">
  <div class="wrap">
    <p data-words="correct|fast">Most small businesses don't need a bigger website. They need one that is correct, fast and kept up to date. That's the part we take off your hands.</p>
    <p class="sign">Proveo Studio</p>
  </div>
</section>

<section class="work" id="work" aria-labelledby="work-h" data-peek-list>
  <div class="wrap" style="position:relative">
    <div class="work-head">
      <div><p class="label" data-reveal>What we build</p><h2 id="work-h" data-reveal style="--d:80ms">Four things, {it('done properly.')}</h2></div>
      <p data-reveal style="--d:160ms">Start with one. Most businesses add the next when they need it, and the same team looks after all of it.</p>
    </div>
    <ul class="rows">
      <li data-reveal><a href="/clinics" data-peek="clinic"><span class="n">01</span><span class="t">Clinic compliance pages</span><span class="d">Rates in Marathi, Hindi and English, itemised-bill promise and a privacy notice, for Maharashtra's new clinic rules.</span><span class="go">{GO}</span></a></li>
      <li data-reveal style="--d:60ms"><a href="/websites" data-peek="web"><span class="n">02</span><span class="t">Business websites</span><span class="d">Fast sites for shops, coaching classes and local services, with call, WhatsApp and directions on every page.</span><span class="go">{GO}</span></a></li>
      <li data-reveal style="--d:120ms"><a href="/web-apps" data-peek="app"><span class="n">03</span><span class="t">Web apps and SaaS</span><span class="d">Logins, databases, dashboards and AI features, for a tool your team uses or a product you sell.</span><span class="go">{GO}</span></a></li>
      <li data-reveal style="--d:180ms"><a href="/payments" data-peek="pay"><span class="n">04</span><span class="t">Razorpay payments</span><span class="d">UPI, cards and netbanking on your site, payment links and monthly subscriptions, tested before they go live.</span><span class="go">{GO}</span></a></li>
    </ul>
    {PEEKS}
  </div>
</section>

{FIT}

<div class="marquee" aria-hidden="true">
  <div class="mq-row">{"".join(f"<span>{w}</span>" for w in ["Rate lists in 3 languages", "UPI checkout", "Staff dashboards", "Itemised bills", "WhatsApp buttons", "Search Console", "Subscriptions", "Privacy notices"] * 2)}</div>
  <div class="mq-row rev">{"".join(f"<span>{w}</span>" for w in ["Clinics", "Coaching classes", "Shops", "Salons", "Labs", "Consultants", "Startups"] * 2)}</div>
</div>

<section class="proof-sec" aria-labelledby="proof-h">
  <div class="aura aura-a" aria-hidden="true" style="left:auto;right:-20vw;top:10%"></div>
  <div class="wrap proof-grid">
    <div>
      <p class="label" data-reveal>Proof</p>
      <h2 id="proof-h" data-reveal style="--d:80ms">We build on what we {it('run ourselves.')}</h2>
      <p class="lead" data-reveal style="--d:140ms">Proveo, our interview-practice platform, is designed, built and run by the same team.</p>
      <ul class="facts" data-reveal style="--d:200ms">
        <li><b>Accounts</b><span>Sign-in for candidates and hiring teams</span></li>
        <li><b>AI features</b><span>Mock interviews with feedback on every answer</span></li>
        <li><b>Payments</b><span>Paid reports through Razorpay checkout</span></li>
        <li><b>Running it</b><span>An admin dashboard for the day-to-day</span></li>
      </ul>
      <div class="actions" data-reveal style="--d:260ms"><a class="btn btn-ghost" href="{PRACTICE}">Visit the site {ARROW}</a></div>
    </div>
    <div class="browser" data-tilt-in>
      <div class="browser-in">
        <div class="browser-bar"><i></i><i></i><i></i><span>interview.proveo.in</span></div>
        <img src="{asset('img/proveo-in.webp')}" width="1169" height="630" loading="lazy" decoding="async" alt="The Proveo interview practice homepage: Rehearse the interview before it counts, with a sample answer marked up by the AI interviewer.">
      </div>
    </div>
  </div>
</section>

{HOW}

<section class="faq-sec" aria-labelledby="faq-h">
  <div class="wrap faq-grid">
    <div><p class="label" data-reveal>Questions</p><h2 id="faq-h" data-reveal style="--d:80ms">Before you<br>{it('write to us.')}</h2></div>
    <div class="faq" data-reveal style="--d:140ms">
      <details><summary>Do I keep my domain and content?</summary><div><p>Yes. Your domain name and your content stay yours.</p></div></details>
      <details><summary>How is the work priced?</summary><div><p>Every project gets a written quote before any work starts, with the price, what's included and the delivery date.</p></div></details>
      <details><summary>Who handles Razorpay sign-up and KYC?</summary><div><p>You do, on Razorpay's own site and in your business's name, because the account and the money are yours. We connect it to your site once it's approved. We never ask for your bank password, OTPs or card numbers.</p></div></details>
      <details><summary>Do I need to learn any software?</summary><div><p>No. With monthly care, you send us the change and we update the site for you.</p></div></details>
    </div>
  </div>
</section>

{closing('Enquiry from studio.proveo.in', f"Tell us what you're {it('building.')}", "Tell us what your business does and what you need. We'll reply with any questions, then a written quote.")}"""

BUSINESS_LD = {
    "@type": "ProfessionalService",
    "@id": f"{SITE}/#business",
    "name": "Proveo Studio",
    "url": SITE,
    "email": EMAIL,
    "image": f"{SITE}/og.png",
    "logo": f"{SITE}/logo.png",
    "description": "Clinic compliance pages, business websites, web apps and Razorpay payment setup for small businesses.",
    "areaServed": {"@type": "Country", "name": "India"},
    "address": {"@type": "PostalAddress", "addressRegion": "Maharashtra", "addressCountry": "IN"},
    "parentOrganization": {"@type": "Organization", "@id": "https://proveo.in/#organization", "name": "Proveo", "url": "https://proveo.in", "sameAs": ["https://www.linkedin.com/company/proveo-in", "https://www.instagram.com/proveo.in/"]},
}
HOME_LD = [BUSINESS_LD, {"@type": "WebSite", "@id": f"{SITE}/#website", "name": "Proveo Studio", "url": SITE, "inLanguage": "en-IN", "publisher": {"@id": BUSINESS_LD["@id"]}}]


def crumbs_ld(*trail: tuple[str, str]) -> dict:
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": SITE + ("" if u == "/" else u)} for i, (n, u) in enumerate([("Home", "/"), *trail], 1)]}

page("/", "Proveo Studio | Websites and web apps for small businesses",
     "Clinic compliance pages, business websites, web apps and Razorpay payment setup for small businesses, from the team behind Proveo.",
     HOME, current="/", jsonld=HOME_LD, full_title=True)



def service_ld(path: str, name: str, description: str, area: str = "India") -> list:
    """Structured data for a service page: what the service is, and where the page sits on the site."""
    kind = "State" if area == "Maharashtra" else "Country"
    return [
        {"@type": "Service", "name": name, "serviceType": name, "description": description,
         "url": SITE + path, "areaServed": {"@type": kind, "name": area},
         "provider": BUSINESS_LD},
        crumbs_ld((name, path)),
    ]


# ================================================================ Service pages: the panel sits on the left
def service_art(n: str, crumb: str, eyebrow: str, h1: str, lead: str, actions: str) -> str:
    return f"""<p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> {crumb}</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">{n} / 04</span>{eyebrow}</p>
<h1 class="svc-title">{h1}</h1>
<p class="lead fade" style="--d:420ms">{lead}</p>
<div class="actions fade" style="--d:540ms">{actions}</div>"""


CLINIC_PANEL = f"""<div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo" data-holo>{RATECARD}</div></div>
  {stamp("Rates shown", "MH", "3 languages", "stamp-card")}
  <div class="chip chip-a" aria-hidden="true"><span class="ico">{TICK}</span><span>Printed board ready<small>For the waiting room</small></span></div>
</div>"""

SITE_PANEL = f"""<div class="phone-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo phone" data-holo>
    <div class="ph-notch" aria-hidden="true"></div>
    <div class="ph-screen" aria-hidden="true">
      <div class="ph-scroll">
        <div class="ps-hero"><span class="ps-tag">Classes 8 to 12 &middot; Vashi</span><b>Bright Minds Coaching</b><span class="ps-btns"><i>Call</i><i class="wa">WhatsApp</i></span></div>
        <div class="ps-card"><b>Class 10 &middot; Maths</b><span>Mon, Wed, Fri &middot; 5 PM</span></div>
        <div class="ps-card"><b>Class 12 &middot; Science</b><span>Tue, Thu, Sat &middot; 6 PM</span></div>
        <div class="ps-card"><b>Results 2026</b><span>See our toppers</span></div>
        <div class="ps-map"><span>Directions</span></div>
        <div class="ps-card"><b>Batches fill early</b><span>Enquire for the next term</span></div>
      </div>
      <span class="ps-wa">WhatsApp us</span>
    </div>
  </div></div>
  <div class="toast-card" aria-hidden="true"><span class="ico">{TICK}</span><span>New enquiry<small>Class 10 &middot; Maths batch</small></span></div>
</div>"""

APP_PANEL = f"""<div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo dash" data-holo aria-hidden="true">
    <div class="dash-top"><b>Bookings</b><span>Today</span></div>
    <div class="dash-big"><b data-count="18">18</b><span>bookings so far</span></div>
    <div class="dash-bars">{"".join(f'<i style="--h:{h};--d:{i * 90}ms"></i>' for i, h in enumerate([38, 52, 46, 70, 64, 88, 76]))}</div>
    <ul class="dash-rows">
      <li><span>10:30</span><b>Riya S.</b><em>Confirmed</em></li>
      <li><span>11:15</span><b>Aman K.</b><em>Confirmed</em></li>
      <li><span>12:00</span><b>Neha P.</b><em class="wait">Paid online</em></li>
    </ul>
  </div></div>
  <div class="chip chip-b" aria-hidden="true"><span class="ico">{TICK}</span><span>Daily report sent<small>To the owner, at 8 PM</small></span></div>
</div>"""

PAY_PANEL = f"""<div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo checkout" data-holo aria-hidden="true">
    <div class="co-top"><span class="co-logo"></span><div><b>Bright Minds Coaching</b><span>December tuition fee</span></div></div>
    <div class="co-opts">
      <span class="on"><i></i><b>UPI</b><em>Pay with any UPI app</em></span>
      <span><i></i><b>Card</b><em>Debit or credit</em></span>
      <span><i></i><b>Netbanking</b><em>All major banks</em></span>
    </div>
    <span class="co-btn"><span class="co-fill"></span><span class="co-label">Pay securely</span></span>
    <div class="co-done"><span class="co-tick">{TICK}</span><b>Payment received</b><span>Settles to the school's bank account</span></div>
  </div></div>
  <div class="chip chip-b co-chip" aria-hidden="true"><span class="ico">{TICK}</span><span>Order marked paid<small>Receipt emailed to the parent</small></span></div>
</div>"""
# ================================================================ Clinics
PLAN_ROWS = [
    ("Best for", "Single-doctor clinics", "Polyclinics, labs, diagnostic centres, small nursing homes"),
    ("Website", "One page: rates, timings, contact, registration", "Up to 5 pages: doctors, services, rates, timings, contact"),
    ("Rate list in Marathi, Hindi and English", "Up to 30 items", "Up to 150 items"),
    ("Printed rate board for the waiting room", "Yes", "Yes, one per department"),
    ("Itemised bill format", "Yes", "Yes"),
    ("Privacy notice and consent lines for the registration form", "Yes", "Full data protection kit: data map, notice, consent, request and breach steps, staff checklist"),
    ("Registration document checklist", "Yes", "Yes, with your details filled in"),
    ("Google Business Profile", "Not included", "Set up and kept current"),
    ("Rate changes", "Updated within 1 working day of your message", "Updated within 1 working day of your message"),
    ("Domain, hosting and security certificate", "Included", "Included"),
    ("Ready in", "7 days after we receive your rate list", "14 days"),
]
TABLE = "".join(f"<tr><th scope=\"row\">{a}</th><td>{b}</td><td>{c}</td></tr>" for a, b, c in PLAN_ROWS)

CLINICS = stage("left", "Introduction", service_art("01", "Clinic pages", "For clinics, labs and diagnostic centres",
    lines("Get your clinic ready", "for Maharashtra's", it("new clinic rules.")),
    "The Maharashtra Clinical Establishments Bill, passed by the Assembly on 16 December 2026, asks every private clinic to show its rates in Marathi, Hindi and English, at the clinic and on its website, and to give itemised bills. We build the page, print the rate board and keep your rates current.",
    f'<a class="btn btn-primary" href="{enquire("Clinic page")}" data-magnet>Ask about your clinic</a>'
    f'<a class="btn btn-ghost" href="/clinics/sample">View a sample clinic page {ARROW}</a>'), CLINIC_PANEL, "An example clinic page. Tap a language to switch.") + f"""

<section class="section white" aria-labelledby="rule-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>What the bill asks for</p><h2 id="rule-h" data-reveal style="--d:80ms">Three things your clinic will need</h2></div></div>
    <div class="grid-3">
      <div class="card" data-reveal><span class="num">01</span><h3>Rates in three languages</h3><p>Your rates shown in Marathi, Hindi and English, at the clinic and on your website.</p></div>
      <div class="card" data-reveal style="--d:80ms"><span class="num">02</span><h3>Itemised bills</h3><p>Bills that list each service, with no charge above the rates you display.</p></div>
      <div class="card" data-reveal style="--d:160ms"><span class="num">03</span><h3>Registration</h3><p>Once the law starts, existing clinics have up to six months to apply for provisional registration.</p></div>
    </div>
    <p class="callout soft" data-reveal style="margin-top:24px">The bill isn't in force yet, and no start date had been announced when we last checked on 25 December 2026. Details can still change before it is. Getting ready now avoids the rush when every clinic needs this at once. Read the <a href="https://prsindia.org/files/bills_acts/bills_states/maharashtra/2026/State_Brief_MH_Clinical_Establishments_Bill_2026.pdf">PRS brief on the bill</a>, or our <a href="/clinics/maharashtra-bill">plain guide for clinics</a>.</p>
  </div>
</section>

<section class="section" aria-labelledby="plans-h">
  <div class="wrap">
    <div class="head">
      <div><p class="eyebrow" data-reveal>Plans</p><h2 id="plans-h" data-reveal style="--d:80ms">Two plans, sized to your clinic</h2></div>
      <p class="muted" data-reveal style="--d:140ms;max-width:28rem">Hosting, the security certificate and your domain are included in both. Ask us for a quote for your clinic.</p>
    </div>
    <div class="plans">
      <article class="plan" data-reveal>
        <div><h3>Clinic Essentials</h3><p class="for">For single-doctor clinics</p></div>
        <ul class="ticks">
          <li>One page: rates, timings, contact and registration</li>
          <li>Rate list of up to 30 items in three languages</li>
          <li>Printed rate board for your waiting room</li>
          <li>Itemised bill format</li>
          <li>Privacy notice and consent lines for your registration form</li>
          <li>Registration document checklist</li>
          <li>Ready 7 days after we receive your rate list</li>
        </ul>
        <a class="btn btn-ghost" href="{enquire('Clinic page', 'I am interested in Clinic Essentials.')}">Ask about Essentials</a>
      </article>
      <article class="plan featured" data-reveal style="--d:100ms">
        <div><h3>Clinic Complete</h3><p class="for">For polyclinics, labs, diagnostic centres and small nursing homes</p></div>
        <ul class="ticks">
          <li>Up to 5 pages: doctors, services, rates, timings, contact</li>
          <li>Rate list of up to 150 items in three languages</li>
          <li>Printed rate board for each department</li>
          <li>Itemised bill format</li>
          <li>Full data protection kit: data map, notice, consent, request and breach steps, staff checklist</li>
          <li>Registration document checklist with your details filled in</li>
          <li>Google Business Profile set up and kept current</li>
          <li>Ready in 14 days</li>
        </ul>
        <a class="btn btn-primary" href="{enquire('Clinic page', 'I am interested in Clinic Complete.')}" data-magnet>Ask about Complete</a>
      </article>
    </div>

    <h3 data-reveal style="margin:56px 0 18px">Compare the plans</h3>
    <div class="table-wrap" role="region" aria-label="Plan comparison" tabindex="0" data-reveal>
      <table class="compare">
        <thead><tr><th scope="col"><span class="muted">What you get</span></th><th scope="col">Clinic Essentials</th><th scope="col">Clinic Complete</th></tr></thead>
        <tbody>{TABLE}</tbody>
      </table>
    </div>
    <p class="callout" data-reveal style="margin-top:24px"><b>You keep</b> your domain name and your content. Filing the registration application stays with you, and we prepare the documents for it.</p>
  </div>
</section>

<section class="section white" aria-labelledby="sample-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow" data-reveal>See it first</p>
      <h2 id="sample-h" data-reveal style="--d:80ms">A ready clinic page, on your phone</h2>
      <p class="lead" data-reveal style="--d:140ms">Our sample page shows a made-up clinic in Vashi: rates in three languages, the itemised-bill promise, the registration section and a privacy section for the data protection law. Below it, a checklist shows which rule each part answers.</p>
      <div class="actions" data-reveal style="--d:200ms"><a class="btn btn-primary" href="/clinics/sample">Open the sample page {ARROW}</a></div>
    </div>
    <ul class="ticks" data-reveal style="--d:120ms">
      <li>Rate board that also prints for the waiting room</li>
      <li>&ldquo;Last updated&rdquo; date on the rates</li>
      <li>Promise of no charge above displayed rates, in all three languages</li>
      <li>Clear privacy contact and a 90-day reply promise</li>
      <li>Timings, address and contact, easy to find</li>
    </ul>
  </div>
</section>

<section class="section" aria-labelledby="cfaq-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>Questions doctors ask</p><h2 id="cfaq-h" data-reveal style="--d:80ms">Straight answers</h2></div></div>
    <div class="faq" data-reveal style="--d:120ms">
      <details><summary>The law isn't in force yet. Why do this now?</summary><div><p>That's right, it isn't in force yet. Once it is, existing clinics have up to six months to apply for provisional registration, and it can be sooner if you already hold a registration that is due to expire. Everyone will want this at once, so getting ready now avoids the rush.</p></div></details>
      <details><summary>I'm already on Practo and Justdial. Isn't that enough?</summary><div><p>Those are listings on their sites. The bill talks about your own website. Your page can link to your Practo profile, so you keep both.</p></div></details>
      <details><summary>Someone I know can make a website. What do you add?</summary><div><p>The three-language rate board, the itemised bill format, the privacy notice, and keeping your rates current every month.</p></div></details>
      <details><summary>I don't want my rates public.</summary><div><p>The bill asks for rates at the clinic and on the website. We keep them short and clear, and you decide the wording.</p></div></details>
      <details><summary>Will you do my registration?</summary><div><p>We prepare the document checklist and fill in the details. You submit the application yourself, since it's in your name.</p></div></details>
      <details><summary>How do rate changes work?</summary><div><p>Send us the new rate, and we update your page within 1 working day. Your printed board shows the same list.</p></div></details>
    </div>
  </div>
</section>

{closing('Clinic page enquiry', f"Ask about {it('your clinic.')}", 'Tell us your clinic name, area and how many doctors you have. We will reply with a written quote, and you can send your current rate list then.')}"""

page("/clinics", "Clinic compliance pages in Maharashtra",
     "Rate lists in Marathi, Hindi and English, itemised bill format and privacy notice for clinics, labs and diagnostic centres in Maharashtra.",
     CLINICS, current="/clinics", cta_subject="Clinic page enquiry",
     jsonld=service_ld("/clinics", "Clinic compliance pages", "Rate lists in Marathi, Hindi and English, itemised bill format and privacy notice for clinics, labs and diagnostic centres.", "Maharashtra"))

# ================================================================ Websites
WEBSITES = stage("left", "Introduction", service_art("02", "Websites", "Business websites",
    lines("A website that", "makes it", it("easy to reach you.")),
    "Clear, fast websites for shops, coaching classes, salons, restaurants and local services. Every page makes it easy to call you, message you on WhatsApp or find your door.",
    f'<a class="btn btn-primary" href="{enquire("Website")}" data-magnet>Ask for a quote</a>'
    f'<a class="btn btn-ghost" href="#included">What\'s included {ARROW}</a>'), SITE_PANEL, "An example site for a made-up coaching class.") + f"""

<section class="section white" id="included" aria-labelledby="inc-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow" data-reveal>What's included</p>
      <h2 id="inc-h" data-reveal style="--d:80ms">Everything a local business site needs</h2>
      <p class="lead" data-reveal style="--d:140ms">Built for phones first, because that's where your customers find you.</p>
    </div>
    <ul class="ticks" data-reveal style="--d:120ms">
      <li>Pages for your services, prices, about and contact</li>
      <li>Call, WhatsApp and directions buttons on every page</li>
      <li>An enquiry form that reaches your email</li>
      <li>Your Google Business Profile linked from the site</li>
      <li>Search basics: page titles, descriptions, a sitemap and Google Search Console</li>
      <li>Your domain and a business email address set up</li>
      <li>Fast loading and a security certificate</li>
    </ul>
  </div>
</section>

<section class="section" aria-labelledby="who-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>Who it's for</p><h2 id="who-h" data-reveal style="--d:80ms">Built around how your customers decide</h2></div></div>
    <div class="grid-3">
      <div class="card" data-reveal><h3>Coaching classes</h3><p>Batches, timings, fees, results and an enquiry button, so parents can compare and call you.</p></div>
      <div class="card" data-reveal style="--d:80ms"><h3>Shops and restaurants</h3><p>What you sell, your hours and location, and a WhatsApp button for orders and questions.</p></div>
      <div class="card" data-reveal style="--d:160ms"><h3>Salons and local services</h3><p>Your services, photos of your work and a quick way to book a slot.</p></div>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="wp-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow" data-reveal>Pricing</p>
      <h2 id="wp-h" data-reveal style="--d:80ms">A written quote, before any work starts</h2>
      <p class="lead" data-reveal style="--d:140ms">The price depends on how many pages you need and whether your content is ready. Tell us about your business, and you'll get the price, what's included and the delivery date in writing.</p>
    </div>
    <div class="callout soft" data-reveal style="--d:120ms"><b>Want to do some of it yourself?</b> Our <a href="/get-found-on-google">checklist for getting found on Google</a> is free to use, with or without us.<br><br><b>Monthly care is optional.</b> Add it if you'd like us to make changes for you, such as new offers, timings or photos. Otherwise the site is yours to run.</div>
  </div>
</section>

{closing('Website enquiry', f"Get a quote for {it('your website.')}", 'Tell us your business name, what you do and the pages you have in mind. A link to a site you like helps too.')}"""

page("/websites", "Websites for small businesses",
     "Mobile-first business websites with call, WhatsApp and directions buttons, enquiry forms and search basics, for small businesses.",
     WEBSITES, current="/websites", cta_subject="Website enquiry",
     jsonld=service_ld("/websites", "Business websites", "Mobile-first websites for shops, coaching classes, salons, restaurants and local services."))

# ================================================================ Web apps
WEBAPPS = stage("left", "Introduction", service_art("03", "Web apps", "Web apps and SaaS",
    lines("Software for the way", f"your business {it('works.')}"),
    "Customer portals, booking systems, internal dashboards and software products you can sell, with logins, a database, payments and AI where they help.",
    f'<a class="btn btn-primary" href="{enquire("Web app")}" data-magnet>Describe your idea</a>'
    f'<a class="btn btn-ghost" href="#example">See a working example {ARROW}</a>'), APP_PANEL, "An example dashboard with made-up bookings.") + f"""

<section class="section white" aria-labelledby="build-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>What we build</p><h2 id="build-h" data-reveal style="--d:80ms">From spreadsheet to software</h2></div></div>
    <div class="grid-2">
      <div class="card" data-reveal><h3>Internal tools and dashboards</h3><p>Replace the shared spreadsheet with a proper app: staff logins, forms, approvals and a daily report.</p></div>
      <div class="card" data-reveal style="--d:80ms"><h3>Booking and order systems</h3><p>Let customers book a slot or place an order online, and see every booking in one place.</p></div>
      <div class="card" data-reveal style="--d:120ms"><h3>Customer portals</h3><p>Give your customers a login to see their orders, documents, results or invoices.</p></div>
      <div class="card" data-reveal style="--d:200ms"><h3>SaaS products</h3><p>Turn your idea into a product with sign-up, monthly plans and payments, ready for first customers.</p></div>
    </div>
  </div>
</section>

<section class="proof-sec" id="example" aria-labelledby="ex-h">
  <div class="wrap proof-grid">
    <div>
      <p class="label" data-reveal>Working example</p>
      <h2 id="ex-h" data-reveal style="--d:80ms">Proveo, built and run by us.</h2>
      <p class="lead" data-reveal style="--d:140ms">Proveo is an AI interview-practice platform for job seekers and hiring teams. We built it, and we run it every day.</p>
      <ul class="facts" data-reveal style="--d:200ms">
        <li><b>Accounts</b><span>Sign-in for candidates and hiring teams</span></li>
        <li><b>AI features</b><span>Mock interviews with feedback on each answer</span></li>
        <li><b>Payments</b><span>Paid reports through Razorpay checkout</span></li>
        <li><b>For employers</b><span>CV screening and tests sent by email</span></li>
      </ul>
      <div class="actions" data-reveal style="--d:260ms"><a class="btn btn-ghost" href="{PRACTICE}">Visit the site {ARROW}</a></div>
    </div>
    <div class="browser" data-tilt-in>
      <div class="browser-in">
        <div class="browser-bar"><i></i><i></i><i></i><span>interview.proveo.in</span></div>
        <img src="{asset('img/proveo-in.webp')}" width="1169" height="630" loading="lazy" decoding="async" alt="The Proveo interview practice homepage with a sample interview answer marked up by the AI interviewer.">
      </div>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="hw-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>How we build</p><h2 id="hw-h" data-reveal style="--d:80ms">Small steps you can see</h2></div></div>
    <ol class="steps">
      <li data-reveal><h3>Agree the first version</h3><p>We list what the first version must do, and leave the rest for later.</p></li>
      <li data-reveal style="--d:80ms"><h3>Written quote</h3><p>Price, scope and delivery date in writing before work starts.</p></li>
      <li data-reveal style="--d:160ms"><h3>Preview links</h3><p>You try each part on a private link as it's built, and tell us what to change.</p></li>
      <li data-reveal style="--d:240ms"><h3>Launch and support</h3><p>We put it live and can look after it monthly as you grow.</p></li>
    </ol>
    <p class="muted" data-reveal style="margin-top:32px;max-width:46rem">We build with widely used, well-supported tools, so another developer can pick the work up later if you ever need them to.</p>
  </div>
</section>

{closing('Web app enquiry', f"Tell us what you want {it('to build.')}", 'Describe what the app should do and who will use it. Rough notes are fine. We will reply with questions, then a written quote.', after_alt=True)}"""

page("/web-apps", "Web apps, dashboards and SaaS products",
     "Customer portals, booking systems, internal dashboards and SaaS products with logins, databases, Razorpay payments and AI features, from the team behind Proveo.",
     WEBAPPS, current="/web-apps", cta_subject="Web app enquiry",
     jsonld=service_ld("/web-apps", "Web apps and SaaS", "Customer portals, booking systems, internal dashboards and SaaS products."))

# ================================================================ Payments
PAYMENTS = stage("left", "Introduction", service_art("04", "Payments", "Razorpay payment setup",
    lines("Let customers", "pay you online,", it("straight to your bank.")),
    "We connect Razorpay to your website so customers can pay by UPI, card or netbanking, and your records update on their own when a payment comes in.",
    f'<a class="btn btn-primary" href="{enquire("Payments")}" data-magnet>Ask about payment setup</a>'
    f'<a class="btn btn-ghost" href="#who">Who does what {ARROW}</a>'), PAY_PANEL, "An example checkout for a made-up coaching class.") + f"""

<section class="section white" aria-labelledby="set-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>What we set up</p><h2 id="set-h" data-reveal style="--d:80ms">Payments that fit how you sell</h2></div></div>
    <div class="grid-2">
      <div class="card" data-reveal><h3>Checkout on your site</h3><p>A pay button on your own pages, with UPI, cards, netbanking and wallets.</p></div>
      <div class="card" data-reveal style="--d:80ms"><h3>Payment links</h3><p>Links you can send on WhatsApp or email for fees, deposits and one-off orders.</p></div>
      <div class="card" data-reveal style="--d:120ms"><h3>Subscriptions</h3><p>Monthly plans and autopay for memberships, tuition fees or software plans.</p></div>
      <div class="card" data-reveal style="--d:200ms"><h3>Automatic updates</h3><p>When a payment succeeds, the order is marked paid and the customer gets a confirmation email.</p></div>
    </div>
  </div>
</section>

<section class="section" id="who" aria-labelledby="who-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>Who does what</p><h2 id="who-h" data-reveal style="--d:80ms">Your account, our integration</h2></div></div>
    <div class="grid-2">
      <div class="card" data-reveal>
        <h3>You</h3>
        <ul class="ticks">
          <li>Sign up on Razorpay's own site, in your business's name</li>
          <li>Complete Razorpay's KYC with your documents and bank account</li>
          <li>Accept Razorpay's terms and choose your settlement account</li>
        </ul>
      </div>
      <div class="card" data-reveal style="--d:100ms">
        <h3>Proveo Studio</h3>
        <ul class="ticks">
          <li>Connect Razorpay to your website</li>
          <li>Set up checkout, payment links or subscriptions</li>
          <li>Test every payment flow in test mode before going live</li>
          <li>Show you how to check payments and refunds in your dashboard</li>
        </ul>
      </div>
    </div>
    <p class="callout" data-reveal style="margin-top:24px"><b>Your money goes straight to your bank.</b> Payments settle from Razorpay into your own bank account. We never ask for your bank password, OTPs or card numbers. Razorpay charges its own fee on each payment, as listed on its site.</p>
  </div>
</section>

{closing('Payment setup enquiry', f"Start taking payments {it('online.')}", 'Tell us your website and what your customers pay for. If you already have a Razorpay account, mention that too.')}"""

page("/payments", "Razorpay payment setup for your website",
     "Razorpay checkout, payment links, subscriptions and automatic order updates on your website. You keep your Razorpay account and payments go to your bank.",
     PAYMENTS, current="/payments", cta_subject="Payment setup enquiry",
     jsonld=service_ld("/payments", "Razorpay payment setup", "Razorpay checkout, payment links and subscriptions connected to a business website."))

# ================================================================ Enquiry form
NEED_CHIPS = "".join(f'<button type="button" aria-pressed="false" data-need="{n}">{n}</button>' for n in NEEDS)
TICK_BIG = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-16"/></svg>'
ENQUIRE = f"""<section class="page-hero enq" aria-labelledby="enq-h">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="grid-bg" aria-hidden="true"></div>
  <div class="wrap enq-grid">
    <div class="enq-side">
      <p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> / Enquire</p>
      <p class="eyebrow fade" style="--d:60ms">Start a project</p>
      <h1 id="enq-h">{lines("Tell us what", it("you need."))}</h1>
      <p class="lead fade" style="--d:420ms">Fill this in and it comes straight to our inbox. We reply by email, usually with a few questions first, then a written quote.</p>
      <ol class="enq-next fade" style="--d:520ms">
        <li><b>We read it</b><span>Every enquiry is read by the people who will build your project.</span></li>
        <li><b>We reply with questions</b><span>Only what we need to price it properly.</span></li>
        <li><b>You get a written quote</b><span>The price, what's included and the date, before any work starts.</span></li>
      </ol>
      <p class="enq-alt fade" style="--d:620ms">Prefer email? Write to <a href="{mailto('Enquiry from studio.proveo.in')}">{EMAIL}</a>.</p>
    </div>
    <div class="enq-card fade" style="--d:300ms" data-spot>
      <form class="enq-form" data-enquiry data-api="{API}" novalidate>
        <div class="field-row">
          <div class="field">
            <label for="f-name">Your name</label>
            <input id="f-name" name="name" type="text" autocomplete="name" maxlength="100" required aria-describedby="e-name">
            <p class="err" id="e-name"></p>
          </div>
          <div class="field">
            <label for="f-business">Business name <span class="opt">optional</span></label>
            <input id="f-business" name="business" type="text" autocomplete="organization" maxlength="150">
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="f-email">Email</label>
            <input id="f-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="200" required aria-describedby="e-email">
            <p class="err" id="e-email"></p>
          </div>
          <div class="field">
            <label for="f-phone">Phone <span class="opt">optional</span></label>
            <input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20">
          </div>
        </div>
        <fieldset class="field">
          <legend>What do you need? <span class="opt">pick any</span></legend>
          <div class="chips enq-chips">{NEED_CHIPS}</div>
        </fieldset>
        <div class="field">
          <label for="f-message">Tell us about it</label>
          <textarea id="f-message" name="message" rows="5" maxlength="3000" required aria-describedby="e-message" placeholder="What your business does, what you'd like built, and any date you're working to."></textarea>
          <p class="err" id="e-message"></p>
        </div>
        <div class="hp" aria-hidden="true"><label for="f-site">Leave this empty</label><input id="f-site" name="company_site" type="text" tabindex="-1" autocomplete="off"></div>
        <p class="form-err" role="alert" hidden></p>
        <div class="enq-foot">
          <button class="btn btn-primary enq-send" type="submit" data-magnet><span class="enq-label">Send enquiry</span> {ARROW}</button>
          <p class="enq-note">We use these details only to reply to you. <a href="/privacy">Privacy</a></p>
        </div>
      </form>
      <div class="enq-done" hidden tabindex="-1">
        <div class="enq-tick">{TICK_BIG}</div>
        <h2>Thanks<span data-done-name></span>.</h2>
        <p>Your enquiry is with us. We'll reply to <b data-done-email></b>.</p>
        <div class="actions"><a class="btn btn-ghost" href="/">Back to the home page</a></div>
      </div>
    </div>
  </div>
</section>"""
page("/enquire", "Send an enquiry", "Tell Proveo Studio what you need: a clinic page, a business website, a web app or Razorpay payments. It comes straight to our inbox and we reply by email.", ENQUIRE, current="/enquire")

# ================================================================ Guides
CHECKED = "25 December 2026"


def article_ld(path: str, headline: str, description: str) -> dict:
    return {"@type": "Article", "headline": headline, "description": description, "image": f"{SITE}/og.png", "inLanguage": "en-IN",
            "mainEntityOfPage": SITE + path, "datePublished": "2026-12-26", "dateModified": "2026-12-26", "author": BUSINESS_LD, "publisher": {"@id": BUSINESS_LD["@id"]}}


def faq_html(items: list[tuple[str, str]]) -> str:
    return '<div class="faq">' + "".join(f"<details><summary>{q}</summary><div><p>{a}</p></div></details>" for q, a in items) + "</div>"


BILL_ROWS = [
    ("Is it law yet?", "Not in force. The Assembly passed it on 16 December 2026, and the Council is reported to have passed it on 17 December. It starts only when the state announces a date."),
    ("Who does it cover?", "Private clinics, hospitals, nursing and maternity homes, day care centres, labs and diagnostic centres, across allopathy, ayurveda, homoeopathy, siddha and unani."),
    ("What must be shown?", "Your rates, in Marathi, Hindi and English, at the clinic and on your website, along with your registration certificate."),
    ("What about bills?", "No charge above the rates you show, and an itemised bill for the patient."),
    ("How long will clinics have?", "Existing clinics get up to six months from the start date to apply for provisional registration. It can be sooner if you hold a registration that is due to expire."),
]
BILL_TABLE = "".join(f'<tr><th scope="row">{a}</th><td>{b}</td></tr>' for a, b in BILL_ROWS)
BILL_FAQ = [
    ("Do I need a website for my clinic today?", "No rule from this bill applies yet. As passed, it asks for your rates on your website as well as at the clinic, so it is worth planning for one."),
    ("Is a Practo or Justdial page enough?", "The bill speaks of the establishment's own website. The detailed rules are still to come, so we would not count on a listing alone."),
    ("Does it apply to a single-doctor clinic?", "Yes. The bill covers clinics of any size in the private sector. The standards can differ by type of clinic once the state sets them."),
    ("What happens to the 1949 nursing homes law?", "The new law would replace the Maharashtra Nursing Homes Registration Act, 1949 once it starts."),
    ("Is this legal advice?", "No. It is a plain summary to help you plan. For a decision about your clinic, read the bill or ask a lawyer or your medical association."),
]
BILL = f"""<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / <a href="/clinics">Clinic pages</a> / Maharashtra clinic bill</p>
    <p class="eyebrow">Guide for clinics</p>
    <h1 style="max-width:18ch">Maharashtra's clinic bill, {it('in plain words.')}</h1>
    <p class="lead">The Maharashtra Clinical Establishments (Registration and Regulation) Bill, 2026 will ask private clinics to register, show their rates in three languages and give itemised bills. It is not in force yet. This is what it says and what you can get ready now.</p>
    <p class="muted" style="margin-top:18px">Last checked {CHECKED}. We update this page when the state announces a start date or rules.</p>
  </div>
</section>

<section class="section white" aria-labelledby="b-short">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">The short version</p><h2 id="b-short">Five questions, answered</h2></div></div>
    <div class="table-wrap" role="region" aria-label="The bill in short" tabindex="0">
      <table class="compare" style="min-width:0"><tbody>{BILL_TABLE}</tbody></table>
    </div>
    <p class="callout soft" style="margin-top:24px">For the detail, read the <a href="https://prsindia.org/files/bills_acts/bills_states/maharashtra/2026/State_Brief_MH_Clinical_Establishments_Bill_2026.pdf">PRS brief on the bill</a>. It covers the version introduced in July 2026. A joint committee changed parts of it before it was passed, so check the final text once it is published.</p>
  </div>
</section>

<section class="section" aria-labelledby="b-now">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">What to do now</p><h2 id="b-now">Four things you can get ready</h2></div><p class="muted" style="max-width:28rem">None of these depend on the final rules, and each one helps patients today.</p></div>
    <ol class="steps">
      <li><h3>Write one rate list</h3><p>Every service you charge for, with one price each. Decide what is included, such as a follow-up visit.</p></li>
      <li><h3>Put it in three languages</h3><p>Marathi, Hindi and English, with the same items in the same order, so the board and the website match.</p></li>
      <li><h3>Fix your bill format</h3><p>One line per service, using the same names as your rate list, so a patient can compare the two.</p></li>
      <li><h3>Collect your papers</h3><p>Current registration, doctors' qualifications and registration numbers, and proof of address, in one folder.</p></li>
    </ol>
  </div>
</section>

<section class="section white" aria-labelledby="b-faq">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">Common questions</p><h2 id="b-faq">Straight answers</h2></div></div>
    {faq_html(BILL_FAQ)}
    <div class="actions" style="margin-top:40px"><a class="btn btn-primary" href="/clinics">See our clinic pages {ARROW}</a><a class="btn btn-ghost" href="/clinics/sample">View a sample page</a></div>
  </div>
</section>

{closing('Clinic page enquiry', f"Want your rates {it('ready early?')}", 'Send us your clinic name and area. We will reply with a written quote for a page with your rates in three languages.')}"""
page("/clinics/maharashtra-bill", "Maharashtra Clinical Establishments Bill 2026: clinic guide",
     "What Maharashtra's new clinic bill asks for: rates in Marathi, Hindi and English, itemised bills and registration. Not in force yet. What to get ready now.",
     BILL, current="/clinics", cta_subject="Clinic page enquiry", full_title=True,
     jsonld=[article_ld("/clinics/maharashtra-bill", "Maharashtra Clinical Establishments Bill 2026: a guide for clinics", "What the bill asks of private clinics, where it stands, and what to get ready."),
             crumbs_ld(("Clinic pages", "/clinics"), ("Maharashtra clinic bill", "/clinics/maharashtra-bill"))])

LOCAL_FAQ = [
    ("Is a Google Business Profile free?", "Yes. Google does not charge for the listing. Be careful with callers who ask for money to list or verify you."),
    ("Can I list my business if I work from home?", "Yes, if you meet customers in person, at your place or theirs. If they don't come to your home, hide the address and set the areas you serve. A business that only works online can't have a profile."),
    ("How long until I show up on Google?", "There is no fixed time, and nobody can promise a position. A profile can show soon after Google verifies it. A new website often takes some weeks to be found and trusted."),
    ("Should I buy reviews?", "No. Google removes fake reviews and can restrict the profile. Ask real customers instead, and reply to every review."),
]
LOCAL = f"""<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Get found on Google</p>
    <p class="eyebrow">Free checklist</p>
    <h1 style="max-width:16ch">Get found {it('on Google.')}</h1>
    <p class="lead">When someone near you searches for what you do, these five things help them find you. You can do all of them yourself, free.</p>
    <div class="actions" style="margin-top:28px"><a class="btn btn-primary" href="#steps">Start the checklist {ARROW}</a><a class="btn btn-ghost" href="/websites">See our websites</a></div>
  </div>
</section>

<section class="section white" id="steps" aria-labelledby="l-steps">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">The checklist</p><h2 id="l-steps">Five steps, in this order</h2></div></div>
    <div class="grid-2">
      <div class="card"><span class="num">01</span><h3>Claim your Google Business Profile</h3><p>Search your business name on Google Maps. If it's there, claim it. If not, add it. Google will ask you to verify, often with a short video of your shop or work.</p>
        <ul class="ticks"><li>Pick the one category that fits best</li><li>Add your real hours, and update them for festivals</li><li>Add photos you took yourself</li></ul></div>
      <div class="card"><span class="num">02</span><h3>Write your name, address and phone one way</h3><p>Matching details help Google and customers see one business, not three. Choose one spelling and use it everywhere, down to "Sector 17" or "Sec-17".</p>
        <ul class="ticks"><li>Your website, on every page</li><li>Your Google profile</li><li>Justdial, Practo, IndiaMART, Facebook and Instagram, wherever you're listed</li></ul></div>
      <div class="card"><span class="num">03</span><h3>Ask for reviews, and answer them</h3><p>Send your review link on WhatsApp the day you finish the job, while it's fresh. Ask everyone, not only the happy ones.</p>
        <ul class="ticks"><li>Reply to every review, good or bad</li><li>Never pay for reviews or offer a discount for them</li><li>Fix what people repeat</li></ul></div>
      <div class="card"><span class="num">04</span><h3>Say what you do and where, on your website</h3><p>A page titled "Physics tuition in Nerul for classes 11 and 12" beats one titled "Welcome". Use the words your customers use.</p>
        <ul class="ticks"><li>One page for each main service</li><li>Prices or a starting price, if you can</li><li>A map, your hours, and call and WhatsApp buttons</li></ul></div>
    </div>
    <div class="card" style="margin-top:18px"><span class="num">05</span><h3>Check that Google can see your site</h3><p>Search for <b style="color:var(--text)">site:yourwebsite.in</b> on Google. If nothing shows, set up Google Search Console, which is free, and submit your sitemap. Then open your site on your phone using mobile data. If it feels slow to you, it feels slow to your customers too.</p></div>
  </div>
</section>

<section class="section" aria-labelledby="l-faq">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">Questions</p><h2 id="l-faq">Good to know before you start</h2></div></div>
    {faq_html(LOCAL_FAQ)}
  </div>
</section>

<section class="section white" aria-labelledby="l-us">
  <div class="wrap split">
    <div>
      <p class="eyebrow">If you'd like help</p>
      <h2 id="l-us">We can do this for you</h2>
      <p class="lead">Proveo Studio builds fast websites for shops, clinics, coaching classes and local services, with page titles, a sitemap and Search Console set up as part of the job.</p>
    </div>
    <ul class="ticks">
      <li><a href="/websites">Business websites</a> with call, WhatsApp and directions buttons</li>
      <li><a href="/clinics">Clinic pages</a> with rates in Marathi, Hindi and English</li>
      <li><a href="/payments">Razorpay payments</a> for fees, deposits and orders</li>
    </ul>
  </div>
</section>

{closing('Website enquiry', f"Need a site {it('for step four?')}", 'Tell us your business name, your area and what you do. We will reply with any questions, then a written quote.')}"""
page("/get-found-on-google", "Get found on Google: a free checklist for local businesses",
     "Five free steps to help local customers find your shop, clinic or class on Google: Business Profile, matching details, reviews, pages and speed.",
     LOCAL, current="/websites", cta_subject="Website enquiry", full_title=True,
     jsonld=[article_ld("/get-found-on-google", "Get found on Google: a free checklist", "Five steps for local businesses, from Google Business Profile to reviews and page speed."),
             crumbs_ld(("Get found on Google", "/get-found-on-google"))])

# ================================================================ Privacy
PRIVACY = f"""<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap prose">
    <p class="crumbs"><a href="/">Home</a> / Privacy</p>
    <h1>Privacy</h1>
    <p class="lead">Last updated {UPDATED}.</p>
    <h2>What this site collects</h2>
    <p>This site has no sign-up, no cookies and no tracking or advertising tags. Our host keeps standard server logs, such as IP addresses and the pages requested, to keep the site running and secure.</p>
    <h2>When you send an enquiry or email us</h2>
    <p>The enquiry form asks for your name, email address, an optional phone number and business name, and what you need. When you send it, we store it in our database and email it to our inbox at {EMAIL}. The same applies if you write to us directly.</p>
    <p>We use these details only to reply, prepare a quote and do the work you ask for. We don't sell them or share them for marketing.</p>
    <h2>Work for clients</h2>
    <p>When we build a site or app for your business, what we handle and how is set out in the quote you accept.</p>
    <h2>Contact</h2>
    <p>For any privacy question, or to ask us to delete your enquiry or emails, write to <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
  </div>
</section>"""

page("/privacy", "Privacy", "How Proveo Studio handles your information.", PRIVACY)

# ================================================================ 404
NOTFOUND = f"""<section class="page-hero nf">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="grid-bg" aria-hidden="true"></div>
  <div class="wrap nf-wrap">
    <div>
      <p class="eyebrow fade" style="--d:0ms">Error 404</p>
      <h1>{lines("We couldn't find", it("that page."))}</h1>
      <p class="lead fade" style="--d:420ms">It may have moved. These are the pages people look for most.</p>
      <div class="actions fade" style="--d:540ms"><a class="btn btn-primary" href="/">Go to the home page</a><a class="btn btn-ghost" href="/clinics">Clinic pages {ARROW}</a></div>
    </div>
    {stamp("Page", "404", "Not found", "stamp-big")}
  </div>
</section>"""
page("/404", "Page not found", "This page doesn't exist on Proveo Studio.", NOTFOUND, extra_head='\n<meta name="robots" content="noindex">')

# ================================================================ Static extras
(ROOT / "favicon.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#07090e"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#1d2433" stroke-width="7.5"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#3ee6a8" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="75 101" transform="rotate(-90 32 32)"/></svg>\n',
    encoding="utf-8",
)
# The sample clinic is left out, and asks not to be listed, because someone looking for a real doctor could find it.
CHANGED = "2027-01-02"
pages = {"/": CHANGED, "/clinics": CHANGED, "/clinics/maharashtra-bill": CHANGED, "/get-found-on-google": CHANGED, "/websites": CHANGED,
         "/web-apps": CHANGED, "/payments": CHANGED, "/enquire": "2026-12-22", "/privacy": "2026-12-22"}
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{SITE}{'' if p == '/' else p}</loc><lastmod>{d}</lastmod></url>\n" for p, d in pages.items())
    + "</urlset>\n",
    encoding="utf-8",
)
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")

# Vercel settings. The one inline script is allowed by its hash, so the policy stays right whenever it changes.
# Styles need 'unsafe-inline' because the pages set animation delays in style attributes.
CSP = "; ".join([
    "default-src 'self'",
    f"script-src 'self' 'sha256-{base64.b64encode(hashlib.sha256(HEAD_JS.encode()).digest()).decode()}'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    f"connect-src 'self' {PRACTICE}",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
])
YEAR = [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]
(ROOT / "vercel.json").write_text(json.dumps({
    "cleanUrls": True,
    "trailingSlash": False,
    # Skip the build when nothing in studio/ changed since this branch's last good deployment (0 = skip, 1 = build).
    "ignoreCommand": '[ -n "$VERCEL_GIT_PREVIOUS_SHA" ] && git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- . && exit 0; exit 1',
    # The guide carried a city's name in its address until January 2027.
    "redirects": [{"source": "/navi-mumbai", "destination": "/get-found-on-google", "permanent": True}],
    "headers": [
        {"source": "/(.*)", "headers": [
            {"key": "Content-Security-Policy", "value": CSP},
            {"key": "X-Content-Type-Options", "value": "nosniff"},
            {"key": "Referrer-Policy", "value": "strict-origin-when-cross-origin"},
            {"key": "X-Frame-Options", "value": "DENY"},
            {"key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()"},
            {"key": "Strict-Transport-Security", "value": "max-age=31536000"},
        ]},
        {"source": "/assets/(.*)", "headers": YEAR},
    ],
}, indent=2) + "\n", encoding="utf-8")
print("built", ROOT)
