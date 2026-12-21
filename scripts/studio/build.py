#!/usr/bin/env python3
"""Builds the Proveo Studio static site (studio.proveo.in) into studio/.

Plain HTML, CSS and one small script (studio/assets/motion.js), so the host needs no build step.
Edit the page bodies below, run `python3 scripts/studio/build.py` from the repo root, and commit
the generated files in studio/.
"""
from __future__ import annotations

import html
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[2] / "studio"
SITE = "https://studio.proveo.in"
EMAIL = "support@proveo.in"
UPDATED = "21 December 2026"
V = "5"  # bump to refresh cached CSS and JS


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


def header(current: str) -> str:
    links = "".join(
        f'<a href="{h}"{" aria-current=\"page\"" if h == current else ""}>{t}</a>' for h, t in NAV
    )
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="site-header{' solid' if current != '/' else ''}">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="Proveo Studio home">
      <span class="wordmark" aria-hidden="true">prove{RING}</span><span class="studio-tag">Studio</span>
    </a>
    <nav class="nav" aria-label="Main">{links}</nav>
    <div class="cta-wrap">
      <a class="btn btn-primary" href="/#contact" data-magnet>Start a project</a>
      <details class="menu">
        <summary aria-label="Open menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></summary>
        <div class="panel">
          <a href="/"{' aria-current="page"' if current == '/' else ''}>Home</a>
          {links}
          <a class="btn btn-primary" href="/#contact">Start a project</a>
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
        <p style="margin-top:16px;max-width:30rem">Websites, web apps and payment setup for small businesses, from the team behind Proveo. Based in Navi Mumbai, Maharashtra.</p>
        <p style="margin-top:14px"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
      </div>
      <nav aria-label="Services">
        <h4>Services</h4>
        <ul>
          <li><a href="/clinics">Clinic compliance pages</a></li>
          <li><a href="/clinics/sample">Sample clinic page</a></li>
          <li><a href="/websites">Business websites</a></li>
          <li><a href="/web-apps">Web apps and SaaS</a></li>
          <li><a href="/payments">Razorpay payment setup</a></li>
        </ul>
      </nav>
      <nav aria-label="Proveo">
        <h4>Proveo</h4>
        <ul>
          <li><a href="https://proveo.in">Interview practice at proveo.in</a></li>
          <li><a href="/#contact">Contact</a></li>
          <li><a href="/privacy">Privacy</a></li>
        </ul>
      </nav>
    </div>
    <div class="foot-base">
      <span>&copy; 2026 Proveo Studio, a service of Proveo.</span>
      <span>Made in Navi Mumbai.</span>
    </div>
  </div>
</footer>"""

WAVE_SVG = '<svg class="wave-top" data-wave viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="wv-back"/><path class="wv-front"/></svg>'


def closing(subject: str, heading: str, text: str, after_alt: bool = False) -> str:
    return f"""<section class="closing{' after-alt' if after_alt else ''}" id="contact" aria-labelledby="contact-h">
  {WAVE_SVG}
  <div class="glow" aria-hidden="true"></div>
  <div class="wrap" style="position:relative;z-index:1">
    <h2 id="contact-h" data-reveal>{heading}</h2>
    <p class="lead" data-reveal style="--d:80ms">{text}</p>
    <a class="mail-big" href="{mailto(subject)}" data-reveal style="--d:160ms">{EMAIL} {ARROW}</a>
    <div class="actions" data-reveal style="--d:220ms">
      <a class="btn btn-primary" href="{mailto(subject)}" data-magnet>Write an email</a>
      <button class="copy" type="button" data-copy="{EMAIL}">Copy address</button>
    </div>
  </div>
</section>"""


HEAD_SCRIPT = (
    "<script>try{var w=sessionStorage.getItem('studio-wipe');"
    "if(w&&Date.now()-+w<4000&&!matchMedia('(prefers-reduced-motion: reduce)').matches)"
    "document.documentElement.classList.add('wiping')}catch(e){}</script>"
)


def page(path: str, title: str, description: str, body: str, current: str = "", extra_head: str = "",
         jsonld: dict | None = None, full_title: bool = False) -> None:
    url = SITE + ("" if path == "/" else path)
    t = title if full_title else f"{title} | Proveo Studio"
    ld = f'\n<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    body_class = "home" if path == "/" else "inner"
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
<link rel="preload" href="/assets/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v={V}">
{HEAD_SCRIPT}
<script src="/assets/motion.js?v={V}" defer></script>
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
</body>
</html>
"""
    out = ROOT / ("index.html" if path == "/" else path.strip("/") + ".html")
    if path == "/404":
        out = ROOT / "404.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding="utf-8")


def page_hero(crumb: str, eyebrow: str, h1: str, lead: str, actions: str, num: str = "", tag: str = "") -> str:
    panel = ""
    attrs = 'class="page-hero"'
    if num:
        attrs = 'class="page-hero has-panel" data-liquid="700"'
        panel = f"""
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="lq-grad" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0f4a39"/><stop offset=".55" stop-color="#0b3a2d"/><stop offset="1" stop-color="#05261c"/></linearGradient></defs>
    <path class="lq-back"/><path class="lq-front" fill="url(#lq-grad)"/>
  </svg>
  <div class="ph-mark" aria-hidden="true"><span class="ph-num">{num}</span><span class="ph-tag">{tag}</span></div>"""
    return f"""<section {attrs}>{panel}
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="grid-bg" aria-hidden="true"></div>
  <div class="wrap">
    <p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> / {crumb}</p>
    <p class="eyebrow fade" style="--d:60ms">{eyebrow}</p>
    <h1>{h1}</h1>
    <p class="lead fade" style="--d:420ms">{lead}</p>
    <div class="actions fade" style="--d:540ms">{actions}</div>
  </div>
</section>"""


def lines(*parts: str, start: int = 120, step: int = 110) -> str:
    return "".join(f'<span class="line"><span style="--d:{start + i * step}ms">{p}</span></span>' for i, p in enumerate(parts))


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

PEEKS = """<div class="peek" aria-hidden="true">
  <div data-peek-pane="clinic"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Rates &middot; दरपत्रक &middot; दर सूची</div><div class="mrow"><span>General consultation</span><b>&#8377;400</b></div><div class="mrow"><span>ECG</span><b>&#8377;300</b></div><div class="mrow"><span>Blood sugar test</span><b>&#8377;80</b></div><span class="mbtn">Itemised bill on request</span></div></div>
  <div data-peek-pane="web"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Bright Minds Coaching</div><div class="mrow"><span>Class 10 &middot; Maths batch</span><span>Mon, Wed, Fri</span></div><div class="mrow"><span>Class 12 &middot; Science</span><span>Tue, Thu, Sat</span></div><div class="mrow"><span>Results 2026</span><span>See toppers</span></div><span class="mbtn">WhatsApp us</span></div></div>
  <div data-peek-pane="app"><div class="mini dark-mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Today</div><div class="mgrid"><span style="--h:40"></span><span style="--h:70"></span><span style="--h:55"></span></div><div class="mrow"><span>Bookings</span><b>18</b></div><div class="mrow"><span>Staff on shift</span><b>4</b></div></div></div>
  <div data-peek-pane="pay"><div class="mini"><div class="mbar"><i></i><i></i><i></i></div><div class="mh">Pay securely</div><div class="pay"><span><b>UPI</b><span>Selected</span></span><span><b>Card</b><span></span></span><span><b>Netbanking</b><span></span></span></div><span class="mbtn">Continue</span></div></div>
</div>"""

HOME = f"""<section class="stage" data-liquid="540" data-holo-zone aria-label="Introduction">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="lq-grad" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0f4a39"/><stop offset=".55" stop-color="#0b3a2d"/><stop offset="1" stop-color="#05261c"/></linearGradient></defs>
    <path class="lq-back"/><path class="lq-front" fill="url(#lq-grad)"/>
  </svg>
  <div class="stage-art">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="aura aura-b" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div style="position:relative;z-index:1;width:100%;max-width:40rem">
      <span class="kicker fade" style="--d:0ms"><span class="dot" aria-hidden="true"></span>Proveo Studio &middot; Navi Mumbai</span>
      <h1 class="hero-title">{lines("We build the part", 'of your business', 'people <span class="grad">see first.</span>')}</h1>
      <p class="hero-lead fade" style="--d:520ms">Websites, web apps and online payments for <b>clinics, coaching classes, shops and growing teams</b>. We design it, build it and keep it running, so you can get back to your work.</p>
      <div class="actions fade" style="--d:640ms">
        <a class="btn btn-primary" href="#contact" data-magnet>Start a project {ARROW}</a>
        <a class="btn btn-ghost" href="#work">See what we build</a>
      </div>
      <ul class="svc-index fade" style="--d:760ms" aria-label="Services">
        <li><a href="/clinics"><span>01</span>Clinic pages</a></li>
        <li><a href="/websites"><span>02</span>Business websites</a></li>
        <li><a href="/web-apps"><span>03</span>Web apps and SaaS</a></li>
        <li><a href="/payments"><span>04</span>Razorpay payments</a></li>
      </ul>
    </div>
  </div>
  <div class="stage-panel">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    <div class="holo-wrap fade" style="--d:500ms">
      <div class="float">
        <div class="holo" data-holo>
          <div class="ratecard" data-cycle role="group" aria-label="Example: a clinic rate list in three languages">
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
          </div>
        </div>
      </div>
      <div class="chip chip-a" aria-hidden="true"><span class="ico"><svg width="16" height="16" viewBox="0 0 20 20"><path d="M5 10.5l3 3 7-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Rate list published<small>Marathi, Hindi, English</small></span></div>
      <div class="chip chip-b" aria-hidden="true"><span class="ico"><svg width="16" height="16" viewBox="0 0 20 20"><rect x="2.5" y="5" width="15" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 8.5h15" stroke="currentColor" stroke-width="1.8"/></svg></span><span>UPI checkout<small>Connected with Razorpay</small></span></div>
    </div>
    <p class="panel-note fade" style="--d:900ms">An example clinic page. Tap a language, or move your pointer over the card.</p>
  </div>
  <a class="scroll-cue fade" style="--d:1100ms" href="#statement"><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span>Scroll</a>
</section>

<section class="statement" id="statement" aria-label="What we do">
  <div class="wrap">
    <p data-words>Most small businesses don't need a bigger website. They need one that is correct, fast and kept up to date. That's the part we take off your hands.</p>
    <p class="sign">Proveo Studio</p>
  </div>
</section>

<section class="work" id="work" aria-labelledby="work-h" data-peek-list>
  <div class="wrap" style="position:relative">
    <div class="work-head">
      <div><p class="label" data-reveal>What we build</p><h2 id="work-h" data-reveal style="--d:80ms">Four things,<br>done properly.</h2></div>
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

<div class="marquee" aria-hidden="true">
  <div class="mq-row">{"".join(f"<span>{w}</span>" for w in ["Rate lists in 3 languages", "UPI checkout", "Staff dashboards", "Itemised bills", "WhatsApp buttons", "Search Console", "Subscriptions", "Privacy notices"] * 2)}</div>
  <div class="mq-row rev">{"".join(f"<span>{w}</span>" for w in ["Clinics", "Coaching classes", "Shops", "Salons", "Labs", "Consultants", "Startups"] * 2)}</div>
</div>

<section class="proof-sec" aria-labelledby="proof-h">
  <div class="aura aura-a" aria-hidden="true" style="left:auto;right:-20vw;top:10%"></div>
  <div class="wrap proof-grid">
    <div>
      <p class="label" data-reveal>Proof</p>
      <h2 id="proof-h" data-reveal style="--d:80ms">We build on what we run ourselves.</h2>
      <p class="lead" data-reveal style="--d:140ms">Proveo, our interview-practice platform at proveo.in, is designed, built and run by the same team.</p>
      <ul class="facts" data-reveal style="--d:200ms">
        <li><b>Accounts</b><span>Sign-in for candidates and hiring teams</span></li>
        <li><b>AI features</b><span>Mock interviews with feedback on every answer</span></li>
        <li><b>Payments</b><span>Paid reports through Razorpay checkout</span></li>
        <li><b>Running it</b><span>An admin dashboard for the day-to-day</span></li>
      </ul>
      <div class="actions" data-reveal style="--d:260ms"><a class="btn btn-ghost" href="https://proveo.in">Visit proveo.in {ARROW}</a></div>
    </div>
    <div class="browser" data-tilt-in>
      <div class="browser-in">
        <div class="browser-bar"><i></i><i></i><i></i><span>proveo.in</span></div>
        <img src="/assets/img/proveo-in.webp" width="1169" height="630" loading="lazy" decoding="async" alt="The proveo.in homepage: Rehearse the interview before it counts, with a sample answer marked up by the AI interviewer.">
      </div>
    </div>
  </div>
</section>

<section class="how" aria-labelledby="how-h">
  <div class="wrap">
    <p class="label" data-reveal>How we work</p>
    <h2 id="how-h" data-reveal style="--d:80ms">From first email to live site.</h2>
    <ol class="how-steps" data-progress>
      <li data-reveal><h3>Tell us what you need</h3><p>Email us what your business does and what you want built. A rate list, a menu or a site you like helps.</p></li>
      <li data-reveal style="--d:90ms"><h3>Get a written quote</h3><p>You see the price, what's included and the delivery date before any work starts.</p></li>
      <li data-reveal style="--d:180ms"><h3>Review a preview</h3><p>We build on a private preview link. Check it on your phone and ask for changes.</p></li>
      <li data-reveal style="--d:270ms"><h3>Go live, then upkeep</h3><p>We put it on your domain. With monthly care, send us a change and we make it for you.</p></li>
    </ol>
  </div>
</section>

<section class="faq-sec" aria-labelledby="faq-h">
  <div class="wrap">
    <p class="label" data-reveal>Questions</p>
    <h2 id="faq-h" data-reveal style="--d:80ms" class="">Before you write to us.</h2>
    <div class="faq" data-reveal style="--d:140ms;margin-top:44px">
      <details><summary>Do I keep my domain and content?</summary><div><p>Yes. Your domain name and your content stay yours.</p></div></details>
      <details><summary>How is the work priced?</summary><div><p>Every project gets a written quote before any work starts, with the price, what's included and the delivery date.</p></div></details>
      <details><summary>Who handles Razorpay sign-up and KYC?</summary><div><p>You do, on Razorpay's own site and in your business's name, because the account and the money are yours. We connect it to your site once it's approved. We never ask for your bank password, OTPs or card numbers.</p></div></details>
      <details><summary>Do I need to learn any software?</summary><div><p>No. With monthly care, you send us the change and we update the site for you.</p></div></details>
    </div>
  </div>
</section>

{closing('Enquiry from studio.proveo.in', "Tell us what you're building.", "Email us what your business does and what you need. We'll reply with any questions, then a written quote.")}"""

HOME_LD = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "Proveo Studio",
    "url": SITE,
    "email": EMAIL,
    "description": "Clinic compliance pages, business websites, web apps and Razorpay payment setup for small businesses.",
    "areaServed": {"@type": "City", "name": "Navi Mumbai"},
    "address": {"@type": "PostalAddress", "addressLocality": "Navi Mumbai", "addressRegion": "Maharashtra", "addressCountry": "IN"},
    "parentOrganization": {"@type": "Organization", "name": "Proveo", "url": "https://proveo.in"},
}

page("/", "Proveo Studio | Websites, web apps and payment setup in Navi Mumbai",
     "Clinic compliance pages, business websites, web apps and Razorpay payment setup for small businesses in Navi Mumbai, from the team behind Proveo.",
     HOME, current="/", jsonld=HOME_LD, full_title=True)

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

CLINICS = page_hero(
    "Clinic pages", "For clinics, labs and diagnostic centres",
    lines("Get your clinic ready", "for Maharashtra's", "new clinic rules."),
    "The Maharashtra Clinical Establishments Bill, passed by the Assembly on 16 December 2026, asks every clinic to show its rates in Marathi, Hindi and English, at the clinic and on its website, and to give itemised bills. We build the page, print the rate board and keep your rates current.",
    f'<a class="btn btn-primary" href="{mailto("Clinic page enquiry", "Clinic name:\nArea:\nNumber of doctors:\n")}" data-magnet>Ask about your clinic</a>'
    f'<a class="btn btn-ghost" href="/clinics/sample">View a sample clinic page {ARROW}</a>',
    num="01", tag="Clinic pages",
) + f"""

<section class="section white" aria-labelledby="rule-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>What the bill asks for</p><h2 id="rule-h" data-reveal style="--d:80ms">Three things your clinic will need</h2></div></div>
    <div class="grid-3">
      <div class="card" data-reveal><span class="num">01</span><h3>Rates in three languages</h3><p>Your rates shown in Marathi, Hindi and English, at the clinic and on your website.</p></div>
      <div class="card" data-reveal style="--d:80ms"><span class="num">02</span><h3>Itemised bills</h3><p>Bills that list each service, with no charge above the rates you display.</p></div>
      <div class="card" data-reveal style="--d:160ms"><span class="num">03</span><h3>Registration</h3><p>Once the bill is notified, existing clinics have six months to register.</p></div>
    </div>
    <p class="callout soft" data-reveal style="margin-top:24px">The bill still has to be notified before it's in force. Getting ready now avoids the rush when every clinic needs this at once. Read the <a href="https://prsindia.org/files/bills_acts/bills_states/maharashtra/2026/State_Brief_MH_Clinical_Establishments_Bill_2026.pdf">PRS brief on the bill</a>.</p>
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
        <a class="btn btn-ghost" href="{mailto('Clinic Essentials enquiry', 'Clinic name:\nArea:\n')}">Ask about Essentials</a>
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
        <a class="btn btn-primary" href="{mailto('Clinic Complete enquiry', 'Clinic name:\nArea:\nNumber of doctors or departments:\n')}" data-magnet>Ask about Complete</a>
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
      <details><summary>The law isn't in force yet. Why do this now?</summary><div><p>That's right, the bill still has to be notified. Then every clinic has six months, and everyone will want this at once. Getting ready now avoids the rush.</p></div></details>
      <details><summary>I'm already on Practo and Justdial. Isn't that enough?</summary><div><p>Those are listings on their sites. The bill talks about your own website. Your page can link to your Practo profile, so you keep both.</p></div></details>
      <details><summary>Someone I know can make a website. What do you add?</summary><div><p>The three-language rate board, the itemised bill format, the privacy notice, and keeping your rates current every month.</p></div></details>
      <details><summary>I don't want my rates public.</summary><div><p>The bill asks for rates at the clinic and on the website. We keep them short and clear, and you decide the wording.</p></div></details>
      <details><summary>Will you do my registration?</summary><div><p>We prepare the document checklist and fill in the details. You submit the application yourself, since it's in your name.</p></div></details>
      <details><summary>How do rate changes work?</summary><div><p>Send us the new rate, and we update your page within 1 working day. Your printed board shows the same list.</p></div></details>
    </div>
  </div>
</section>

{closing('Clinic page enquiry', 'Ask about your clinic.', 'Email us your clinic name, area and how many doctors you have. Send your current rate list too, and we will reply with a written quote.')}"""

page("/clinics", "Clinic compliance pages for Maharashtra's new clinic rules",
     "Rate lists in Marathi, Hindi and English, itemised bill format and privacy notice for clinics, labs and diagnostic centres in Maharashtra.",
     CLINICS, current="/clinics")

# ================================================================ Websites
WEBSITES = page_hero(
    "Websites", "Business websites",
    lines("A website that makes it", "easy to reach you."),
    "Clear, fast websites for shops, coaching classes, salons, restaurants and local services. Every page makes it easy to call you, message you on WhatsApp or find your door.",
    f'<a class="btn btn-primary" href="{mailto("Website enquiry", "Business name:\nWhat you do:\nPages you need:\n")}" data-magnet>Ask for a quote</a>'
    f'<a class="btn btn-ghost" href="#included">What\'s included {ARROW}</a>',
    num="02", tag="Websites",
) + f"""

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
    <div class="callout soft" data-reveal style="--d:120ms"><b>Monthly care is optional.</b> Add it if you'd like us to make changes for you, such as new offers, timings or photos. Otherwise the site is yours to run.</div>
  </div>
</section>

{closing('Website enquiry', 'Get a quote for your website.', 'Email us your business name, what you do and the pages you have in mind. A link to a site you like helps too.')}"""

page("/websites", "Business websites for shops, coaching classes and local services",
     "Mobile-first business websites with call, WhatsApp and directions buttons, enquiry forms and search basics, for small businesses in Navi Mumbai.",
     WEBSITES, current="/websites")

# ================================================================ Web apps
WEBAPPS = page_hero(
    "Web apps", "Web apps and SaaS",
    lines("Software for the way", "your business works."),
    "Customer portals, booking systems, internal dashboards and software products you can sell, with logins, a database, payments and AI where they help.",
    f'<a class="btn btn-primary" href="{mailto("Web app enquiry", "What the app should do:\nWho will use it:\n")}" data-magnet>Describe your idea</a>'
    f'<a class="btn btn-ghost" href="#example">See a working example {ARROW}</a>',
    num="03", tag="Web apps",
) + f"""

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
      <p class="lead" data-reveal style="--d:140ms">Proveo at proveo.in is an AI interview-practice platform for job seekers and hiring teams. We built it, and we run it every day.</p>
      <ul class="facts" data-reveal style="--d:200ms">
        <li><b>Accounts</b><span>Sign-in for candidates and hiring teams</span></li>
        <li><b>AI features</b><span>Mock interviews with feedback on each answer</span></li>
        <li><b>Payments</b><span>Paid reports through Razorpay checkout</span></li>
        <li><b>For employers</b><span>CV screening and tests sent by email</span></li>
      </ul>
      <div class="actions" data-reveal style="--d:260ms"><a class="btn btn-ghost" href="https://proveo.in">Visit proveo.in {ARROW}</a></div>
    </div>
    <div class="browser" data-tilt-in>
      <div class="browser-in">
        <div class="browser-bar"><i></i><i></i><i></i><span>proveo.in</span></div>
        <img src="/assets/img/proveo-in.webp" width="1169" height="630" loading="lazy" decoding="async" alt="The proveo.in homepage with a sample interview answer marked up by the AI interviewer.">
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

{closing('Web app enquiry', 'Tell us what you want to build.', 'Describe what the app should do and who will use it. Rough notes are fine. We will reply with questions, then a written quote.', after_alt=True)}"""

page("/web-apps", "Web apps, dashboards and SaaS products",
     "Customer portals, booking systems, internal dashboards and SaaS products with logins, databases, Razorpay payments and AI features, from the team behind Proveo.",
     WEBAPPS, current="/web-apps")

# ================================================================ Payments
PAYMENTS = page_hero(
    "Payments", "Razorpay payment setup",
    lines("Let customers pay you", "online, straight to", "your bank."),
    "We connect Razorpay to your website so customers can pay by UPI, card or netbanking, and your records update on their own when a payment comes in.",
    f'<a class="btn btn-primary" href="{mailto("Payment setup enquiry", "Your website:\nWhat customers pay for:\n")}" data-magnet>Ask about payment setup</a>'
    f'<a class="btn btn-ghost" href="#who">Who does what {ARROW}</a>',
    num="04", tag="Payments",
) + f"""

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

{closing('Payment setup enquiry', 'Start taking payments online.', 'Tell us your website and what your customers pay for. If you already have a Razorpay account, mention that too.')}"""

page("/payments", "Razorpay payment setup for your website",
     "Razorpay checkout, payment links, subscriptions and automatic order updates set up on your website. You keep your Razorpay account; payments go straight to your bank.",
     PAYMENTS, current="/payments")

# ================================================================ Privacy
PRIVACY = f"""<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap prose">
    <p class="crumbs"><a href="/">Home</a> / Privacy</p>
    <h1>Privacy</h1>
    <p class="lead">Last updated {UPDATED}.</p>
    <h2>What this site collects</h2>
    <p>This site has no sign-up, no forms, no cookies and no tracking or advertising tags. Our host keeps standard server logs, such as IP addresses and the pages requested, to keep the site running and secure.</p>
    <h2>When you email us</h2>
    <p>If you write to {EMAIL}, we use your name, email address and what you tell us about your business only to reply, prepare a quote and do the work you ask for. We don't sell or share it for marketing.</p>
    <h2>Work for clients</h2>
    <p>When we build a site or app for your business, what we handle and how is set out in the quote you accept.</p>
    <h2>Contact</h2>
    <p>For any privacy question, or to ask us to delete your emails, write to <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
  </div>
</section>"""

page("/privacy", "Privacy", "How Proveo Studio handles your information.", PRIVACY)

# ================================================================ 404
NOTFOUND = page_hero(
    "Page not found", "Page not found",
    lines("We couldn't find", "that page."),
    "It may have moved. These are the pages people look for most.",
    f'<a class="btn btn-primary" href="/">Go to the home page</a><a class="btn btn-ghost" href="/clinics">Clinic pages {ARROW}</a>',
)
page("/404", "Page not found", "This page doesn't exist on Proveo Studio.", NOTFOUND, extra_head='\n<meta name="robots" content="noindex">')

# ================================================================ Static extras
(ROOT / "favicon.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#07090e"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#1d2433" stroke-width="7.5"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#3ee6a8" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="75 101" transform="rotate(-90 32 32)"/></svg>\n',
    encoding="utf-8",
)
pages = ["/", "/clinics", "/clinics/sample", "/websites", "/web-apps", "/payments", "/privacy"]
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{SITE}{'' if p == '/' else p}</loc><lastmod>2026-12-21</lastmod></url>\n" for p in pages)
    + "</urlset>\n",
    encoding="utf-8",
)
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
print("built", ROOT)
