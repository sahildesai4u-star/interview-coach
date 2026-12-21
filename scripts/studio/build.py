#!/usr/bin/env python3
"""Builds the Proveo Studio static site (studio.proveo.in) into studio/.

The site is plain HTML and CSS so it needs no build step on the host. Edit the
page bodies below, run `python3 scripts/studio/build.py` from the repo root, and
commit the generated files in studio/.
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


def mailto(subject: str, body: str = "") -> str:
    q = f"subject={quote(subject)}"
    if body:
        q += f"&body={quote(body)}"
    return f"mailto:{EMAIL}?{q}"


RING = (
    '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14.5" fill="none" stroke="#dfe3f3" stroke-width="7"/>'
    '<circle cx="20" cy="20" r="14.5" fill="none" stroke="#10b981" stroke-width="7" stroke-linecap="round" stroke-dasharray="68 91" transform="rotate(-90 20 20)"/></svg>'
)

ICONS = {
    "clinic": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M13 11v6M10 14h6"/></svg>',
    "web": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/><path d="M7 13h6M7 16h4"/></svg>',
    "app": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/></svg>',
    "pay": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/><path d="M7 14.5h4"/><path d="M15.5 13.5l1.5 1.5 3-3"/></svg>',
}

NAV = [
    ("/clinics", "Clinic pages"),
    ("/websites", "Websites"),
    ("/web-apps", "Web apps"),
    ("/payments", "Payments"),
]

ARROW = '<span class="arrow" aria-hidden="true">&rarr;</span>'


def header(current: str) -> str:
    links = "".join(
        f'<a href="{h}"{" aria-current=\"page\"" if h == current else ""}>{t}</a>' for h, t in NAV
    )
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="Proveo Studio home">
      <span class="wordmark" aria-hidden="true">prove{RING}</span><span class="studio-tag">Studio</span>
    </a>
    <nav class="nav" aria-label="Main">
      {links}
      <a class="btn btn-primary" href="/#contact">Contact us</a>
    </nav>
    <details class="menu">
      <summary aria-label="Open menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></summary>
      <div class="panel">
        <a href="/"{' aria-current="page"' if current == '/' else ''}>Home</a>
        {links}
        <a class="btn btn-primary" href="/#contact">Contact us</a>
      </div>
    </details>
  </div>
</header>"""


FOOTER = f"""<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <div>
        <a class="brand" href="/" aria-label="Proveo Studio home"><span class="wordmark" aria-hidden="true">prove{RING}</span><span class="studio-tag">Studio</span></a>
        <p class="muted" style="margin-top:14px;max-width:30rem">Websites, web apps and payment setup for small businesses, from the team behind Proveo. Based in Navi Mumbai, Maharashtra.</p>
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
      <span>Prices in Indian rupees.</span>
    </div>
  </div>
</footer>
<script>
document.querySelectorAll('[data-copy]').forEach(function (b) {{
  b.addEventListener('click', function () {{
    var t = b.getAttribute('data-copy');
    var done = function () {{ var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () {{ b.textContent = o; }}, 1600); }};
    if (navigator.clipboard) {{ navigator.clipboard.writeText(t).then(done, function () {{}}); }}
  }});
}});
document.addEventListener('click', function (e) {{
  var m = document.querySelector('details.menu[open]');
  if (m && !m.contains(e.target)) m.removeAttribute('open');
}});
</script>"""


def contact_band(subject: str, heading: str = "Tell us about your business", text: str = "Email us what your business does and what you need. We'll reply with any questions, then a written quote.") -> str:
    return f"""<section class="section dark" id="contact" aria-labelledby="contact-h">
  <div class="wrap cta">
    <div>
      <p class="eyebrow">Contact</p>
      <h2 id="contact-h">{heading}</h2>
      <p class="lead">{text}</p>
    </div>
    <div class="mailbox">
      <p>Write to us at</p>
      <a class="addr" href="{mailto(subject)}">{EMAIL}</a>
      <div class="actions" style="margin-top:0">
        <a class="btn btn-primary" href="{mailto(subject)}">Write an email</a>
        <button class="copy" type="button" data-copy="{EMAIL}">Copy address</button>
      </div>
    </div>
  </div>
</section>"""


def page(path: str, title: str, description: str, body: str, current: str = "", extra_head: str = "", jsonld: dict | None = None, full_title: bool = False) -> None:
    url = SITE + ("" if path == "/" else path)
    t = title if full_title else f"{title} | Proveo Studio"
    ld = f'\n<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    doc = f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(t)}</title>
<meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#eef1f5">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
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
<body>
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


# ---------------------------------------------------------------- Home
HOME = f"""<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <p class="eyebrow">Proveo Studio &middot; Navi Mumbai</p>
      <h1>Websites, web apps and payments, <span class="hl">built and looked after</span> for your business.</h1>
      <p class="lead">We build clinic compliance pages, business websites and custom web apps, and connect Razorpay so your customers can pay online. One team does the build and the upkeep, priced in rupees.</p>
      <div class="actions">
        <a class="btn btn-primary" href="{mailto('Enquiry from studio.proveo.in')}">Email us your requirement</a>
        <a class="btn btn-ghost" href="/clinics">See clinic plans {ARROW}</a>
      </div>
      <ul class="trust">
        <li>Fixed prices for clinic pages</li>
        <li>Written quote before work starts</li>
        <li>Your domain and content stay yours</li>
      </ul>
    </div>
    <figure class="sheet" style="margin:0" aria-label="Examples of what we build">
      <div class="sheet-top"><i></i><i></i><i></i><span>What we build</span></div>
      <div class="sheet-body">
        <div class="row"><div><b>Clinic rate list</b><small>English, Marathi and Hindi, with dates</small></div><span class="pill">Clinics</span></div>
        <div class="row"><div><b>Coaching class website</b><small>Batches, fees, results and enquiries</small></div><span class="pill y">Websites</span></div>
        <div class="row"><div><b>Booking dashboard</b><small>Staff logins and a daily report</small></div><span class="pill n">Web apps</span></div>
        <div class="row"><div><b>Online checkout</b><small>UPI, cards and netbanking via Razorpay</small></div><span class="pill">Payments</span></div>
      </div>
    </figure>
  </div>
</section>

<section class="section white" aria-labelledby="services-h">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow">Services</p>
        <h2 id="services-h">Four things we do well</h2>
      </div>
      <p class="muted" style="max-width:26rem">Start with one. Most businesses add the next when they need it, and the same team looks after all of it.</p>
    </div>
    <div class="grid-4">
      <a class="card" href="/clinics">
        <span class="icon">{ICONS['clinic']}</span>
        <h3>Clinic compliance pages</h3>
        <p>Your rate list in Marathi, Hindi and English, an itemised-bill promise and a privacy notice, ready for Maharashtra's new clinic rules. From &#8377;10,000 setup.</p>
        <span class="more">Clinic plans {ARROW}</span>
      </a>
      <a class="card" href="/websites">
        <span class="icon">{ICONS['web']}</span>
        <h3>Business websites</h3>
        <p>Clear, fast sites for shops, coaching classes, salons and local services, with call, WhatsApp and directions buttons on every page.</p>
        <span class="more">Websites {ARROW}</span>
      </a>
      <a class="card" href="/web-apps">
        <span class="icon">{ICONS['app']}</span>
        <h3>Web apps and SaaS</h3>
        <p>Logins, databases, dashboards and AI features, for an internal tool that replaces a spreadsheet or a product you want to sell.</p>
        <span class="more">Web apps {ARROW}</span>
      </a>
      <a class="card" href="/payments">
        <span class="icon">{ICONS['pay']}</span>
        <h3>Razorpay payment setup</h3>
        <p>Online payments on your site: UPI, cards and netbanking, payment links and monthly subscriptions, tested before they go live.</p>
        <span class="more">Payments {ARROW}</span>
      </a>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="clinic-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow">New in Maharashtra</p>
      <h2 id="clinic-h">Clinics will need their rates on a website</h2>
      <p class="lead">The Maharashtra Clinical Establishments Bill, passed by the Assembly on 16 December 2026, asks clinics to show their rates in Marathi, Hindi and English, at the clinic and on their website, and to give itemised bills. Once it's notified, existing clinics get six months to register.</p>
      <div class="actions">
        <a class="btn btn-primary" href="/clinics">See clinic plans</a>
        <a class="btn btn-ghost" href="/clinics/sample">View a sample clinic page {ARROW}</a>
      </div>
    </div>
    <div class="sheet" aria-hidden="true">
      <div class="sheet-top"><i></i><i></i><i></i><span>Rates &middot; &#2342;&#2352;&#2346;&#2340;&#2381;&#2352;&#2325; &middot; &#2342;&#2352; &#2360;&#2370;&#2330;&#2368;</span></div>
      <div class="sheet-body">
        <div class="row"><div><b>General consultation</b><small>&#2360;&#2366;&#2350;&#2366;&#2344;&#2381;&#2351; &#2340;&#2346;&#2366;&#2360;&#2339;&#2368; &middot; &#2360;&#2366;&#2350;&#2366;&#2344;&#2381;&#2351; &#2346;&#2352;&#2366;&#2350;&#2352;&#2381;&#2358;</small></div><b>&#8377;400</b></div>
        <div class="row"><div><b>ECG</b><small>&#2312;&#2360;&#2368;&#2332;&#2368; &middot; &#2312;&#2360;&#2368;&#2332;&#2368;</small></div><b>&#8377;300</b></div>
        <div class="row"><div><b>Blood sugar test</b><small>&#2352;&#2325;&#2381;&#2340;&#2366;&#2340;&#2368;&#2354; &#2360;&#2366;&#2326;&#2352; &#2340;&#2346;&#2366;&#2360;&#2339;&#2368; &middot; &#2348;&#2381;&#2354;&#2337; &#2358;&#2369;&#2327;&#2352; &#2332;&#2366;&#2306;&#2330;</small></div><b>&#8377;80</b></div>
        <p class="small muted" style="padding:2px 4px 0">From our sample page for a made-up clinic.</p>
      </div>
    </div>
  </div>
</section>

<section class="section dark" aria-labelledby="proof-h">
  <div class="wrap proof">
    <div>
      <p class="eyebrow">Proof</p>
      <h2 id="proof-h">We build on what we run ourselves</h2>
      <p class="lead">Proveo, our interview-practice platform at proveo.in, is built and run by the same team. It uses the same building blocks a client web app needs.</p>
      <ul class="stack">
        <li>Sign-in and accounts</li><li>Database</li><li>Razorpay payments</li><li>AI features</li><li>Admin dashboards</li><li>Email</li>
      </ul>
      <div class="actions"><a class="btn btn-ghost" href="https://proveo.in">Visit proveo.in {ARROW}</a></div>
    </div>
    <ul class="ticks" style="font-size:1.05rem">
      <li>Candidates practise mock interviews and get AI feedback on their answers.</li>
      <li>Paid interview reports are charged through Razorpay checkout.</li>
      <li>Hiring teams screen CVs and send tests by email.</li>
      <li>Everything runs on widely used tools, so another developer can pick it up.</li>
    </ul>
  </div>
</section>

<section class="section" aria-labelledby="how-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">How we work</p><h2 id="how-h">From first email to live site</h2></div></div>
    <ol class="steps">
      <li><h3>Tell us what you need</h3><p>Email us what your business does and what you want built. A rate list, a menu or a site you like helps.</p></li>
      <li><h3>Get a written quote</h3><p>You see the price, what's included and the delivery date before any work starts. Clinic plans have fixed prices.</p></li>
      <li><h3>Review a preview</h3><p>We build on a private preview link. Check it on your phone and ask for changes.</p></li>
      <li><h3>Go live, then upkeep</h3><p>We put it on your domain. With monthly care, send us a change and we update it for you.</p></li>
    </ol>
  </div>
</section>

<section class="section white" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">Questions</p><h2 id="faq-h">Before you write to us</h2></div></div>
    <div class="faq">
      <details><summary>Do I keep my domain and content?</summary><div><p>Yes. Your domain name and your content stay yours.</p></div></details>
      <details><summary>How do I pay for the work?</summary><div><p>For clinic plans, you pay half the setup fee to start and half when the page goes live. Monthly care is billed at the start of each month, and you can stop it with 30 days' notice.</p><p>For websites, web apps and payment setup, the written quote sets out the payment schedule before work starts.</p></div></details>
      <details><summary>Who handles Razorpay sign-up and KYC?</summary><div><p>You do, on Razorpay's own site and in your business's name, because the account and the money are yours. We connect it to your site once it's approved. We never ask for your bank password, OTPs or card numbers.</p></div></details>
      <details><summary>Do I need to learn any software?</summary><div><p>No. With monthly care, you send us the change and we update the site for you.</p></div></details>
    </div>
  </div>
</section>

{contact_band('Enquiry from studio.proveo.in')}"""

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

# ---------------------------------------------------------------- Clinics
PLAN_ROWS = [
    ("Best for", "Single-doctor clinics", "Polyclinics, labs, diagnostic centres, small nursing homes"),
    ("One-time setup", "&#8377;10,000", "&#8377;20,000"),
    ("Monthly care", "&#8377;1,500", "&#8377;5,000"),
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

CLINICS = f"""<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Clinic pages</p>
    <p class="eyebrow">For clinics, labs and diagnostic centres</p>
    <h1>Get your clinic ready for Maharashtra's new clinic rules</h1>
    <p class="lead">The Maharashtra Clinical Establishments Bill, passed by the Assembly on 16 December 2026, asks every clinic to show its rates in Marathi, Hindi and English, at the clinic and on its website, and to give itemised bills. We build the page, print the rate board and keep your rates current.</p>
    <div class="actions">
      <a class="btn btn-primary" href="{mailto('Clinic page enquiry', 'Clinic name:\nArea:\nNumber of doctors:\n')}">Ask about your clinic</a>
      <a class="btn btn-ghost" href="/clinics/sample">View a sample clinic page {ARROW}</a>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="rule-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">What the bill asks for</p><h2 id="rule-h">Three things your clinic will need</h2></div></div>
    <div class="grid-3">
      <div class="card"><span class="num">01</span><h3>Rates in three languages</h3><p>Your rates shown in Marathi, Hindi and English, at the clinic and on your website.</p></div>
      <div class="card"><span class="num">02</span><h3>Itemised bills</h3><p>Bills that list each service, with no charge above the rates you display.</p></div>
      <div class="card"><span class="num">03</span><h3>Registration</h3><p>Once the bill is notified, existing clinics have six months to register.</p></div>
    </div>
    <p class="callout soft" style="margin-top:24px">The bill still has to be notified before it's in force. Getting ready now costs the same, and it avoids the rush when every clinic needs this at once. Read the <a href="https://prsindia.org/files/bills_acts/bills_states/maharashtra/2026/State_Brief_MH_Clinical_Establishments_Bill_2026.pdf">PRS brief on the bill</a>.</p>
  </div>
</section>

<section class="section" aria-labelledby="plans-h">
  <div class="wrap">
    <div class="head">
      <div><p class="eyebrow">Plans</p><h2 id="plans-h">Two plans, fixed prices</h2></div>
      <p class="muted" style="max-width:28rem">Hosting, the security certificate and your domain are included in both. Prices are in Indian rupees.</p>
    </div>
    <div class="plans">
      <article class="plan">
        <div><h3>Clinic Essentials</h3><p class="for">For single-doctor clinics</p></div>
        <div class="price"><b>&#8377;10,000</b><span>one-time setup</span><span class="plus">+ &#8377;1,500 a month</span></div>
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
      <article class="plan featured">
        <div><h3>Clinic Complete</h3><p class="for">For polyclinics, labs, diagnostic centres and small nursing homes</p></div>
        <div class="price"><b>&#8377;20,000</b><span>one-time setup</span><span class="plus">+ &#8377;5,000 a month</span></div>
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
        <a class="btn btn-primary" href="{mailto('Clinic Complete enquiry', 'Clinic name:\nArea:\nNumber of doctors or departments:\n')}">Ask about Complete</a>
      </article>
    </div>

    <h3 style="margin:48px 0 16px">Compare the plans</h3>
    <div class="table-wrap" role="region" aria-label="Plan comparison" tabindex="0">
      <table class="compare">
        <thead><tr><th scope="col"><span class="muted">What you get</span></th><th scope="col">Clinic Essentials</th><th scope="col">Clinic Complete</th></tr></thead>
        <tbody>{TABLE}</tbody>
      </table>
    </div>

    <div class="grid-2" style="margin-top:24px">
      <div class="callout"><b>Payment:</b> half the setup fee to start, half when the page goes live. Monthly care is billed at the start of each month, and you can stop it with 30 days' notice.</div>
      <div class="callout"><b>You keep:</b> your domain name and your content. Filing the registration application stays with you, and we prepare the documents for it.</div>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="sample-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow">See it first</p>
      <h2 id="sample-h">A ready clinic page, on your phone</h2>
      <p class="lead">Our sample page shows a made-up clinic in Vashi: rates in three languages, the itemised-bill promise, the registration section and a privacy section for the data protection law. Below it, a checklist shows which rule each part answers.</p>
      <div class="actions"><a class="btn btn-primary" href="/clinics/sample">Open the sample page {ARROW}</a></div>
    </div>
    <ul class="ticks">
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
    <div class="head"><div><p class="eyebrow">Questions doctors ask</p><h2 id="cfaq-h">Straight answers</h2></div></div>
    <div class="faq">
      <details><summary>The law isn't in force yet. Why do this now?</summary><div><p>That's right, the bill still has to be notified. Then every clinic has six months, and everyone will want this at once. Getting ready now costs the same and avoids the rush.</p></div></details>
      <details><summary>I'm already on Practo and Justdial. Isn't that enough?</summary><div><p>Those are listings on their sites. The bill talks about your own website. Your page can link to your Practo profile, so you keep both.</p></div></details>
      <details><summary>Someone I know can make a website. What do you add?</summary><div><p>The three-language rate board, the itemised bill format, the privacy notice, and keeping your rates current every month.</p></div></details>
      <details><summary>I don't want my rates public.</summary><div><p>The bill asks for rates at the clinic and on the website. We keep them short and clear, and you decide the wording.</p></div></details>
      <details><summary>Will you do my registration?</summary><div><p>We prepare the document checklist and fill in the details. You submit the application yourself, since it's in your name.</p></div></details>
      <details><summary>How do rate changes work?</summary><div><p>Send us the new rate, and we update your page within 1 working day. Your printed board shows the same list.</p></div></details>
    </div>
  </div>
</section>

{contact_band('Clinic page enquiry', 'Ask about your clinic', 'Email us your clinic name, area and how many doctors you have. If you send your current rate list, your page and rate board will be ready within a week on Clinic Essentials.')}"""

page("/clinics", "Clinic compliance pages for Maharashtra's new clinic rules",
     "Rate lists in Marathi, Hindi and English, itemised bill format and privacy notice for clinics, labs and diagnostic centres. Clinic Essentials from Rs 10,000 setup.",
     CLINICS, current="/clinics")

# ---------------------------------------------------------------- Websites
WEBSITES = f"""<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Websites</p>
    <p class="eyebrow">Business websites</p>
    <h1>A website that makes it easy for customers to reach you</h1>
    <p class="lead">Clear, fast websites for shops, coaching classes, salons, restaurants and local services. Every page makes it easy to call you, message you on WhatsApp or find your door.</p>
    <div class="actions">
      <a class="btn btn-primary" href="{mailto('Website enquiry', 'Business name:\nWhat you do:\nPages you need:\n')}">Ask for a quote</a>
      <a class="btn btn-ghost" href="#included">What's included {ARROW}</a>
    </div>
  </div>
</section>

<section class="section white" id="included" aria-labelledby="inc-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow">What's included</p>
      <h2 id="inc-h">Everything a local business site needs</h2>
      <p class="lead">Built mobile-first, because that's where your customers find you.</p>
    </div>
    <ul class="ticks">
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
    <div class="head"><div><p class="eyebrow">Who it's for</p><h2 id="who-h">Built around how your customers decide</h2></div></div>
    <div class="grid-3">
      <div class="card"><h3>Coaching classes</h3><p>Batches, timings, fees, results and an enquiry button, so parents can compare and call you.</p></div>
      <div class="card"><h3>Shops and restaurants</h3><p>What you sell, your hours and location, and a WhatsApp button for orders and questions.</p></div>
      <div class="card"><h3>Salons and local services</h3><p>Services with prices, photos of your work and a quick way to book a slot.</p></div>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="wp-h">
  <div class="wrap split">
    <div>
      <p class="eyebrow">Pricing</p>
      <h2 id="wp-h">A written quote, before any work starts</h2>
      <p class="lead">Website prices depend on how many pages you need and whether you have your content ready. Tell us about your business, and you'll get the price, what's included and the delivery date in writing.</p>
    </div>
    <div class="callout soft"><b>Monthly care is optional.</b> Add it if you'd like us to make changes for you, such as new prices, offers or photos. Otherwise the site is yours to run.</div>
  </div>
</section>

{contact_band('Website enquiry', 'Get a quote for your website', 'Email us your business name, what you do and the pages you have in mind. A link to a site you like helps too.')}"""

page("/websites", "Business websites for shops, coaching classes and local services",
     "Mobile-first business websites with call, WhatsApp and directions buttons, enquiry forms and search basics, for small businesses in Navi Mumbai.",
     WEBSITES, current="/websites")

# ---------------------------------------------------------------- Web apps
WEBAPPS = f"""<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Web apps</p>
    <p class="eyebrow">Web apps and SaaS</p>
    <h1>Software for the way your business actually works</h1>
    <p class="lead">Customer portals, booking systems, internal dashboards and software products you can sell, with logins, a database, payments and AI where they help.</p>
    <div class="actions">
      <a class="btn btn-primary" href="{mailto('Web app enquiry', 'What the app should do:\nWho will use it:\n')}">Describe your idea</a>
      <a class="btn btn-ghost" href="#example">See a working example {ARROW}</a>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="build-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">What we build</p><h2 id="build-h">From spreadsheet to software</h2></div></div>
    <div class="grid-2">
      <div class="card"><h3>Internal tools and dashboards</h3><p>Replace the shared spreadsheet with a proper app: staff logins, forms, approvals and a daily report.</p></div>
      <div class="card"><h3>Booking and order systems</h3><p>Let customers book a slot or place an order online, and see every booking in one place.</p></div>
      <div class="card"><h3>Customer portals</h3><p>Give your customers a login to see their orders, documents, results or invoices.</p></div>
      <div class="card"><h3>SaaS products</h3><p>Turn your idea into a product with sign-up, monthly plans and payments, ready for first customers.</p></div>
    </div>
  </div>
</section>

<section class="section dark" id="example" aria-labelledby="ex-h">
  <div class="wrap proof">
    <div>
      <p class="eyebrow">Working example</p>
      <h2 id="ex-h">Proveo, built and run by us</h2>
      <p class="lead">Proveo at proveo.in is an AI interview-practice platform for job seekers and hiring teams. We built it, and we run it every day.</p>
      <div class="actions"><a class="btn btn-ghost" href="https://proveo.in">Visit proveo.in {ARROW}</a></div>
    </div>
    <ul class="ticks" style="font-size:1.05rem">
      <li>Sign-in and accounts for candidates and hiring teams</li>
      <li>AI mock interviews with feedback on each answer</li>
      <li>Paid reports through Razorpay checkout</li>
      <li>CV screening and tests sent by email for employers</li>
      <li>An admin dashboard to run the business</li>
    </ul>
  </div>
</section>

<section class="section" aria-labelledby="hw-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">How we build</p><h2 id="hw-h">Small steps you can see</h2></div></div>
    <ol class="steps">
      <li><h3>Agree the first version</h3><p>We list what the first version must do, and leave the rest for later.</p></li>
      <li><h3>Written quote</h3><p>Price, scope and delivery date in writing before work starts.</p></li>
      <li><h3>Preview links</h3><p>You try each part on a private link as it's built, and tell us what to change.</p></li>
      <li><h3>Launch and support</h3><p>We put it live and can look after it monthly as you grow.</p></li>
    </ol>
    <p class="muted" style="margin-top:28px;max-width:46rem">We build with widely used, well-supported tools, so another developer can pick the work up later if you ever need them to.</p>
  </div>
</section>

{contact_band('Web app enquiry', 'Tell us what you want to build', 'Describe what the app should do and who will use it. Rough notes are fine. We will reply with questions, then a written quote.')}"""

page("/web-apps", "Web apps, dashboards and SaaS products",
     "Customer portals, booking systems, internal dashboards and SaaS products with logins, databases, Razorpay payments and AI features, from the team behind Proveo.",
     WEBAPPS, current="/web-apps")

# ---------------------------------------------------------------- Payments
PAYMENTS = f"""<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Payments</p>
    <p class="eyebrow">Razorpay payment setup</p>
    <h1>Let customers pay you online, straight to your bank</h1>
    <p class="lead">We connect Razorpay to your website so customers can pay by UPI, card or netbanking, and your records update on their own when a payment comes in.</p>
    <div class="actions">
      <a class="btn btn-primary" href="{mailto('Payment setup enquiry', 'Your website:\nWhat customers pay for:\n')}">Ask about payment setup</a>
      <a class="btn btn-ghost" href="#who">Who does what {ARROW}</a>
    </div>
  </div>
</section>

<section class="section white" aria-labelledby="set-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">What we set up</p><h2 id="set-h">Payments that fit how you sell</h2></div></div>
    <div class="grid-2">
      <div class="card"><h3>Checkout on your site</h3><p>A pay button on your own pages, with UPI, cards, netbanking and wallets.</p></div>
      <div class="card"><h3>Payment links</h3><p>Links you can send on WhatsApp or email for fees, deposits and one-off orders.</p></div>
      <div class="card"><h3>Subscriptions</h3><p>Monthly plans and autopay for memberships, tuition fees or software plans.</p></div>
      <div class="card"><h3>Automatic updates</h3><p>When a payment succeeds, the order is marked paid and the customer gets a confirmation email.</p></div>
    </div>
  </div>
</section>

<section class="section" id="who" aria-labelledby="who-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">Who does what</p><h2 id="who-h">Your account, our integration</h2></div></div>
    <div class="grid-2">
      <div class="card">
        <h3>You</h3>
        <ul class="ticks">
          <li>Sign up on Razorpay's own site, in your business's name</li>
          <li>Complete Razorpay's KYC with your documents and bank account</li>
          <li>Accept Razorpay's terms and choose your settlement account</li>
        </ul>
      </div>
      <div class="card">
        <h3>Proveo Studio</h3>
        <ul class="ticks">
          <li>Connect Razorpay to your website</li>
          <li>Set up checkout, payment links or subscriptions</li>
          <li>Test every payment flow in test mode before going live</li>
          <li>Show you how to check payments and refunds in your dashboard</li>
        </ul>
      </div>
    </div>
    <p class="callout" style="margin-top:24px"><b>Your money goes straight to your bank.</b> Payments settle from Razorpay into your own bank account. We never ask for your bank password, OTPs or card numbers. Razorpay charges its own fee on each payment, as listed on its site.</p>
  </div>
</section>

{contact_band('Payment setup enquiry', 'Start taking payments online', 'Tell us your website and what your customers pay for. If you already have a Razorpay account, mention that too.')}"""

page("/payments", "Razorpay payment setup for your website",
     "Razorpay checkout, payment links, subscriptions and automatic order updates set up on your website. You keep your Razorpay account; payments go straight to your bank.",
     PAYMENTS, current="/payments")

# ---------------------------------------------------------------- Privacy
PRIVACY = f"""<section class="page-hero">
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

# ---------------------------------------------------------------- 404
NOTFOUND = f"""<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">Page not found</p>
    <h1>We couldn't find that page</h1>
    <p class="lead">It may have moved. These are the pages people look for most.</p>
    <div class="actions">
      <a class="btn btn-primary" href="/">Go to the home page</a>
      <a class="btn btn-ghost" href="/clinics">Clinic plans {ARROW}</a>
    </div>
  </div>
</section>"""

page("/404", "Page not found", "This page doesn't exist on Proveo Studio.", NOTFOUND, extra_head='\n<meta name="robots" content="noindex">')

# ---------------------------------------------------------------- Static extras
(ROOT / "favicon.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0f1330"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#2a2f5a" stroke-width="7.5"/>'
    '<circle cx="32" cy="32" r="16" fill="none" stroke="#34d399" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="75 101" transform="rotate(-90 32 32)"/></svg>\n',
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
