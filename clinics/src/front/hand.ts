// The pages about work that Proveo Studio does by hand, and its two guides. They came from Studio's own site, words and all.
// Each one is ready-made HTML: see html.ts for why.
import { ARROW, closing, TICK } from "./html.ts";

export type HandPage = { path: string; title: string; desc: string; body: string; /** Ticked in the enquiry form when someone comes from here. */ need: string; crumbs: [string, string][]; staged: boolean; service?: { name: string; area: "City" | "State" }; article?: string };

export const CLINICS: HandPage = {
  path: "/clinics", title: "Clinic compliance pages in Maharashtra", need: "Clinic page", staged: true, crumbs: [["Clinic pages", "/clinics"]], service: { name: "Clinic compliance pages", area: "State" },
  desc: "Rate lists in Marathi, Hindi and English, itemised bill format and privacy notice for clinics, labs and diagnostic centres in Maharashtra.",
  body: `<section class="lstage" data-side="left" data-holo-zone aria-label="Introduction">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="lq-back"/><path class="lq-front"/>
  </svg>
  <div class="st-art" style="--lx:85.19%">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="st-art-in"><p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> Clinic pages</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">01 / 04</span>For clinics, labs and diagnostic centres</p>
<h1 class="svc-title"><span class="line"><span style="--d:120ms">Get your clinic ready</span></span><span class="line"><span style="--d:230ms">for Maharashtra's</span></span><span class="line"><span style="--d:340ms"><em class="it">new clinic rules.</em></span></span></h1>
<p class="lead fade" style="--d:420ms">The Maharashtra Clinical Establishments Bill, passed by the Assembly on 16 December 2026, asks every private clinic to show its rates in Marathi, Hindi and English, at the clinic and on its website, and to give itemised bills. We build the page, print the rate board and keep your rates current.</p>
<div class="actions fade" style="--d:540ms"><a class="btn btn-primary" href="/enquire?need=Clinic%20page" data-magnet>Ask about your clinic</a><a class="btn btn-ghost" href="/design/clinic/neem">View a sample clinic page ${ARROW}</a></div></div>
  </div>
  <div class="st-panel" style="--lx:0%">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    <div class="st-panel-in"><div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo" data-holo><div class="ratecard" data-cycle role="group" aria-label="Example: a clinic rate list in three languages">
  <div class="rc-top">
    <span class="rc-clinic"><i aria-hidden="true"></i>Sample Family Clinic</span>
    <span class="rc-tabs" role="tablist" aria-label="Language">
      <button type="button" role="tab" data-tab aria-selected="true">EN</button>
      <button type="button" role="tab" data-tab aria-selected="false" lang="mr">मराठी</button>
      <button type="button" role="tab" data-tab aria-selected="false" lang="hi">हिंदी</button>
    </span>
  </div>
  <div class="rc-body"><div class="rc-pane on" data-pane lang="en"><div class="rc-row"><span>General consultation</span><b>&#8377;400</b></div><div class="rc-row"><span>Follow-up within 7 days</span><b>&#8377;200</b></div><div class="rc-row"><span>ECG</span><b>&#8377;300</b></div><div class="rc-row"><span>Blood sugar test</span><b>&#8377;80</b></div><div class="rc-row"><span>Medical certificate</span><b>&#8377;200</b></div></div><div class="rc-pane" data-pane lang="mr"><div class="rc-row"><span>सामान्य तपासणी</span><b>&#8377;400</b></div><div class="rc-row"><span>७ दिवसांतील पुन्हा तपासणी</span><b>&#8377;200</b></div><div class="rc-row"><span>ईसीजी</span><b>&#8377;300</b></div><div class="rc-row"><span>रक्तातील साखर तपासणी</span><b>&#8377;80</b></div><div class="rc-row"><span>वैद्यकीय प्रमाणपत्र</span><b>&#8377;200</b></div></div><div class="rc-pane" data-pane lang="hi"><div class="rc-row"><span>सामान्य परामर्श</span><b>&#8377;400</b></div><div class="rc-row"><span>7 दिनों में दोबारा परामर्श</span><b>&#8377;200</b></div><div class="rc-row"><span>ईसीजी</span><b>&#8377;300</b></div><div class="rc-row"><span>ब्लड शुगर जांच</span><b>&#8377;80</b></div><div class="rc-row"><span>मेडिकल सर्टिफिकेट</span><b>&#8377;200</b></div></div></div>
  <div class="rc-foot"><span class="stampy" data-stamp>Updated today</span><span>Itemised bills on request</span></div>
</div></div></div>
  <span class="stamp stamp-card" aria-hidden="true"><span>Rates shown</span><b>MH</b><span>3 languages</span></span>
  <div class="chip chip-a" aria-hidden="true"><span class="ico">${TICK}</span><span>Printed board ready<small>For the waiting room</small></span></div>
</div><p class="panel-note fade" style="--d:1000ms">An example clinic page. Tap a language to switch.</p></div>
  </div>
</section>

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
        <a class="btn btn-ghost" href="/enquire?need=Clinic%20page&amp;about=I%20am%20interested%20in%20Clinic%20Essentials.">Ask about Essentials</a>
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
        <a class="btn btn-primary" href="/enquire?need=Clinic%20page&amp;about=I%20am%20interested%20in%20Clinic%20Complete." data-magnet>Ask about Complete</a>
      </article>
    </div>

    <h3 data-reveal style="margin:56px 0 18px">Compare the plans</h3>
    <div class="table-wrap" role="region" aria-label="Plan comparison" tabindex="0" data-reveal>
      <table class="compare">
        <thead><tr><th scope="col"><span class="muted">What you get</span></th><th scope="col">Clinic Essentials</th><th scope="col">Clinic Complete</th></tr></thead>
        <tbody><tr><th scope="row">Best for</th><td>Single-doctor clinics</td><td>Polyclinics, labs, diagnostic centres, small nursing homes</td></tr><tr><th scope="row">Website</th><td>One page: rates, timings, contact, registration</td><td>Up to 5 pages: doctors, services, rates, timings, contact</td></tr><tr><th scope="row">Rate list in Marathi, Hindi and English</th><td>Up to 30 items</td><td>Up to 150 items</td></tr><tr><th scope="row">Printed rate board for the waiting room</th><td>Yes</td><td>Yes, one per department</td></tr><tr><th scope="row">Itemised bill format</th><td>Yes</td><td>Yes</td></tr><tr><th scope="row">Privacy notice and consent lines for the registration form</th><td>Yes</td><td>Full data protection kit: data map, notice, consent, request and breach steps, staff checklist</td></tr><tr><th scope="row">Registration document checklist</th><td>Yes</td><td>Yes, with your details filled in</td></tr><tr><th scope="row">Google Business Profile</th><td>Not included</td><td>Set up and kept current</td></tr><tr><th scope="row">Rate changes</th><td>Updated within 1 working day of your message</td><td>Updated within 1 working day of your message</td></tr><tr><th scope="row">Domain, hosting and security certificate</th><td>Included</td><td>Included</td></tr><tr><th scope="row">Ready in</th><td>7 days after we receive your rate list</td><td>14 days</td></tr></tbody>
      </table>
    </div>
    <p class="callout" data-reveal style="margin-top:24px"><b>You keep</b> your domain name and your content. Filing the registration application stays with you, and we prepare the documents for it.</p>
  </div>
</section>

<section class="section selfband" aria-labelledby="self-h"><div class="wrap split">
<div><p class="eyebrow" data-reveal>Rather do it yourself?</p><h2 id="self-h" data-reveal style="--d:80ms">Put your rate list up yourself, with AI</h2>
<p class="lead" data-reveal style="--d:140ms">Photograph the rate board on your wall and tick each price as right. AI writes the page in English, Marathi and Hindi, and a person at Proveo checks it within 2 working days. The 14 free days start on the day you turn it on.</p>
<div class="actions" data-reveal style="--d:200ms"><a class="btn btn-primary" href="/register?trade=clinic">Build it yourself ${ARROW}</a><a class="btn btn-ghost" href="/for/clinics">How it works for clinics</a></div></div>
<figure class="sketch" data-reveal style="--d:120ms"><a href="/for/clinics"><img src="/front/img/clinic-neem.webp" width="640" height="382" loading="lazy" decoding="async" alt="A drawn clinic site: families sit on a bench around a neem tree beside a clinic door."><span>Sunrise Family Clinic, a made-up sample</span></a></figure>
</div></section>

<section class="section white" aria-labelledby="sample-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>Rule by rule</p><h2 id="sample-h" data-reveal style="--d:80ms">What we put on the page, and why</h2></div><a class="btn btn-ghost" href="/design/clinic/neem" data-reveal style="--d:140ms">Open a sample clinic site ${ARROW}</a></div>
    <div class="table-wrap" role="region" aria-label="What each part of a clinic page answers" tabindex="0" data-reveal>
      <table class="compare"><thead><tr><th scope="col">On the page</th><th scope="col">What it answers</th></tr></thead><tbody>
      <tr><th scope="row">Rates in Marathi, Hindi and English, with the date they were last changed</th><td>The clinic bill, once it is in force. The same list prints as your waiting-room board.</td></tr>
      <tr><th scope="row">A promise of no charge above the rates shown, and an itemised bill on request</th><td>The clinic bill, once it is in force.</td></tr>
      <tr><th scope="row">A place for your registration certificate and number</th><td>The clinic bill. We add the number when you receive it.</td></tr>
      <tr><th scope="row">What details you collect from patients, and why</th><td>The data protection law, which asks for a clear notice.</td></tr>
      <tr><th scope="row">A privacy contact, and how to ask for details to be corrected or deleted</th><td>The data protection law.</td></tr>
      <tr><th scope="row">Reminders only for patients who said yes</th><td>The data protection law. Saying no later is just as easy.</td></tr>
      </tbody></table>
    </div>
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

${closing("Clinic page enquiry", "Clinic page", "Ask about <em class=\"it\">your clinic.</em>", "Tell us your clinic name, area and how many doctors you have. We will reply with a written quote, and you can send your current rate list then.")}`,
};

export const WEBSITES: HandPage = {
  path: "/websites", title: "Business websites in Navi Mumbai", need: "Website", staged: true, crumbs: [["Websites", "/websites"]], service: { name: "Business websites", area: "City" },
  desc: "Mobile-first business websites with call, WhatsApp and directions buttons, enquiry forms and search basics, for small businesses in Navi Mumbai.",
  body: `<section class="lstage" data-side="left" data-holo-zone aria-label="Introduction">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="lq-back"/><path class="lq-front"/>
  </svg>
  <div class="st-art" style="--lx:85.19%">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="st-art-in"><p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> Websites</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">02 / 04</span>Business websites</p>
<h1 class="svc-title"><span class="line"><span style="--d:120ms">A website that</span></span><span class="line"><span style="--d:230ms">makes it</span></span><span class="line"><span style="--d:340ms"><em class="it">easy to reach you.</em></span></span></h1>
<p class="lead fade" style="--d:420ms">Clear, fast websites for shops, coaching classes, salons, restaurants and local services. Every page makes it easy to call you, message you on WhatsApp or find your door.</p>
<div class="actions fade" style="--d:540ms"><a class="btn btn-primary" href="/enquire?need=Website" data-magnet>Ask for a quote</a><a class="btn btn-ghost" href="#included">What's included ${ARROW}</a></div></div>
  </div>
  <div class="st-panel" style="--lx:0%">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    <div class="st-panel-in"><div class="phone-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo phone" data-holo>
    <div class="ph-notch" aria-hidden="true"></div>
    <div class="ph-screen" aria-hidden="true">
      <div class="ph-scroll">
        <div class="ps-drawn"><img src="/front/img/classes-kites-tall.webp" width="560" height="713" alt=""><b>Ganit Varga</b><span>Fifteen in a batch, so every doubt gets asked</span></div>
        <div class="ps-card"><b>Class 10 &middot; Maths</b><span>Mon, Wed, Fri &middot; 5 PM &middot; &#8377;1,800 a month</span></div>
        <div class="ps-card"><b>Class 10 &middot; Science</b><span>Tue, Thu, Sat &middot; 5 PM &middot; &#8377;1,800 a month</span></div>
        <div class="ps-card"><b>Class 9 &middot; Both</b><span>Four evenings a week</span></div>
        <div class="ps-map"><span>Directions</span></div>
        <div class="ps-card"><b>Sit in on one class</b><span>Free, before you decide</span></div>
      </div>
      <span class="ps-wa">WhatsApp us</span>
    </div>
  </div></div>
  <div class="toast-card" aria-hidden="true"><span class="ico">${TICK}</span><span>New enquiry<small>Class 10 &middot; Maths batch</small></span></div>
</div><p class="panel-note fade" style="--d:1000ms">A sample site for a made-up tuition class.</p></div>
  </div>
</section>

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

<section class="section selfband" aria-labelledby="self-h"><div class="wrap split">
<div><p class="eyebrow" data-reveal>Rather do it yourself?</p><h2 id="self-h" data-reveal style="--d:80ms">A small site, built by you in an evening</h2>
<p class="lead" data-reveal style="--d:140ms">Say what you do, or photograph your price list, and AI builds the site while you watch. A person at Proveo checks it before it opens. It suits one shop, class, salon or kitchen.</p>
<div class="actions" data-reveal style="--d:200ms"><a class="btn btn-primary" href="/register?trade=other">Build it yourself ${ARROW}</a><a class="btn btn-ghost" href="/#samples">See the samples</a></div></div>
<figure class="sketch" data-reveal style="--d:120ms"><a href="/#samples"><img src="/front/img/classes-kites.webp" width="640" height="382" loading="lazy" decoding="async" alt="A drawn site for a tuition class: a family flies kites with sums on them from a terrace."><span>Ganit Varga, a made-up sample</span></a></figure>
</div></section>

<section class="section" aria-labelledby="who-h">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow" data-reveal>Who it's for</p><h2 id="who-h" data-reveal style="--d:80ms">Built around how your customers decide</h2></div></div>
    <div class="grid-3">
      <div class="card" data-reveal><h3>Coaching classes</h3><p>Batches, timings, fees, teachers and an enquiry button, so parents can compare and call you.</p></div>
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
    <div class="callout soft" data-reveal style="--d:120ms"><b>Want to do some of it yourself?</b> Our <a href="/navi-mumbai">checklist for getting found on Google in Navi Mumbai</a> is free to use, with or without us.<br><br><b>Monthly care is optional.</b> Add it if you'd like us to make changes for you, such as new offers, timings or photos. Otherwise the site is yours to run.</div>
  </div>
</section>

${closing("Website enquiry", "Website", "Get a quote for <em class=\"it\">your website.</em>", "Tell us your business name, what you do and the pages you have in mind. A link to a site you like helps too.")}`,
};

export const WEB_APPS: HandPage = {
  path: "/web-apps", title: "Web apps, dashboards and SaaS products", need: "Web app", staged: true, crumbs: [["Web apps", "/web-apps"]], service: { name: "Web apps and SaaS", area: "City" },
  desc: "Customer portals, booking systems, internal dashboards and SaaS products with logins, databases, Razorpay payments and AI features, from the team behind Proveo.",
  body: `<section class="lstage" data-side="left" data-holo-zone aria-label="Introduction">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="lq-back"/><path class="lq-front"/>
  </svg>
  <div class="st-art" style="--lx:85.19%">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="st-art-in"><p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> Web apps</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">03 / 04</span>Web apps and SaaS</p>
<h1 class="svc-title"><span class="line"><span style="--d:120ms">Software for the way</span></span><span class="line"><span style="--d:230ms">your business <em class="it">works.</em></span></span></h1>
<p class="lead fade" style="--d:420ms">Customer portals, booking systems, internal dashboards and software products you can sell, with logins, a database, payments and AI where they help.</p>
<div class="actions fade" style="--d:540ms"><a class="btn btn-primary" href="/enquire?need=Web%20app" data-magnet>Describe your idea</a><a class="btn btn-ghost" href="#example">See a working example ${ARROW}</a></div></div>
  </div>
  <div class="st-panel" style="--lx:0%">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    <div class="st-panel-in"><div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo dash" data-holo aria-hidden="true">
    <div class="dash-top"><b>Bookings</b><span>Today</span></div>
    <div class="dash-big"><b data-count="18">18</b><span>bookings so far</span></div>
    <div class="dash-bars"><i style="--h:38;--d:0ms"></i><i style="--h:52;--d:90ms"></i><i style="--h:46;--d:180ms"></i><i style="--h:70;--d:270ms"></i><i style="--h:64;--d:360ms"></i><i style="--h:88;--d:450ms"></i><i style="--h:76;--d:540ms"></i></div>
    <ul class="dash-rows">
      <li><span>10:30</span><b>Riya S.</b><em>Confirmed</em></li>
      <li><span>11:15</span><b>Aman K.</b><em>Confirmed</em></li>
      <li><span>12:00</span><b>Neha P.</b><em class="wait">Paid online</em></li>
    </ul>
  </div></div>
  <div class="chip chip-b" aria-hidden="true"><span class="ico">${TICK}</span><span>Daily report sent<small>To the owner, at 8 PM</small></span></div>
</div><p class="panel-note fade" style="--d:1000ms">An example dashboard with made-up bookings.</p></div>
  </div>
</section>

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
      <div class="actions" data-reveal style="--d:260ms"><a class="btn btn-ghost" href="https://interview.proveo.in">Visit the site ${ARROW}</a></div>
    </div>
    <div class="browser" data-tilt-in>
      <div class="browser-in">
        <div class="browser-bar"><i></i><i></i><i></i><span>interview.proveo.in</span></div>
        <img src="/front/img/proveo-in.webp" width="1169" height="630" loading="lazy" decoding="async" alt="The Proveo interview practice homepage with a sample interview answer marked up by the AI interviewer.">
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

${closing("Web app enquiry", "Web app", "Tell us what you want <em class=\"it\">to build.</em>", "Describe what the app should do and who will use it. Rough notes are fine. We will reply with questions, then a written quote.", true)}`,
};

export const PAYMENTS: HandPage = {
  path: "/payments", title: "Razorpay payment setup for your website", need: "Payments", staged: true, crumbs: [["Payments", "/payments"]], service: { name: "Razorpay payment setup", area: "City" },
  desc: "Razorpay checkout, payment links, subscriptions and automatic order updates on your website. You keep your Razorpay account and payments go to your bank.",
  body: `<section class="lstage" data-side="left" data-holo-zone aria-label="Introduction">
  <svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="lq-back"/><path class="lq-front"/>
  </svg>
  <div class="st-art" style="--lx:85.19%">
    <div class="aura aura-a" aria-hidden="true"></div>
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="st-art-in"><p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> <span aria-hidden="true">/</span> Payments</p>
<p class="eyebrow fade" style="--d:60ms"><span class="sn">04 / 04</span>Razorpay payment setup</p>
<h1 class="svc-title"><span class="line"><span style="--d:120ms">Let customers</span></span><span class="line"><span style="--d:230ms">pay you online,</span></span><span class="line"><span style="--d:340ms"><em class="it">straight to your bank.</em></span></span></h1>
<p class="lead fade" style="--d:420ms">We connect Razorpay to your website so customers can pay by UPI, card or netbanking, and your records update on their own when a payment comes in.</p>
<div class="actions fade" style="--d:540ms"><a class="btn btn-primary" href="/enquire?need=Payments" data-magnet>Ask about payment setup</a><a class="btn btn-ghost" href="#who">Who does what ${ARROW}</a></div></div>
  </div>
  <div class="st-panel" style="--lx:0%">
    <svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>
    <div class="st-panel-in"><div class="holo-wrap fade" style="--d:450ms">
  <div class="float"><div class="holo checkout" data-holo aria-hidden="true">
    <div class="co-top"><span class="co-logo"></span><div><b>Ganit Varga</b><span>December tuition fee</span></div></div>
    <div class="co-opts">
      <span class="on"><i></i><b>UPI</b><em>Pay with any UPI app</em></span>
      <span><i></i><b>Card</b><em>Debit or credit</em></span>
      <span><i></i><b>Netbanking</b><em>All major banks</em></span>
    </div>
    <span class="co-btn"><span class="co-fill"></span><span class="co-label">Pay securely</span></span>
    <div class="co-done"><span class="co-tick">${TICK}</span><b>Payment received</b><span>Settles to the class's bank account</span></div>
  </div></div>
  <div class="chip chip-b co-chip" aria-hidden="true"><span class="ico">${TICK}</span><span>Order marked paid<small>Receipt emailed to the parent</small></span></div>
</div><p class="panel-note fade" style="--d:1000ms">A sample checkout for a made-up tuition class.</p></div>
  </div>
</section>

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

${closing("Payment setup enquiry", "Payments", "Start taking payments <em class=\"it\">online.</em>", "Tell us your website and what your customers pay for. If you already have a Razorpay account, mention that too.")}`,
};

export const NAVI_MUMBAI: HandPage = {
  path: "/navi-mumbai", title: "Get found on Google in Navi Mumbai: free checklist", need: "Website", staged: false, crumbs: [["Get found in Navi Mumbai", "/navi-mumbai"]], article: "Get found on Google in Navi Mumbai: a free checklist",
  desc: "Five free steps to help customers in Navi Mumbai find your shop, clinic or class on Google: Business Profile, matching details, reviews, pages and speed.",
  body: `<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Get found in Navi Mumbai</p>
    <p class="eyebrow">Free checklist</p>
    <h1 style="max-width:16ch">Get found on Google <em class="it">in Navi Mumbai.</em></h1>
    <p class="lead">When someone in Vashi, Nerul, Kharghar or Panvel searches for what you do, these five things help them find you. You can do all of them yourself, free.</p>
    <div class="actions" style="margin-top:28px"><a class="btn btn-primary" href="#steps">Start the checklist ${ARROW}</a><a class="btn btn-ghost" href="/websites">See our websites</a></div>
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
    <div class="faq"><details><summary>Is a Google Business Profile free?</summary><div><p>Yes. Google does not charge for the listing. Be careful with callers who ask for money to list or verify you.</p></div></details><details><summary>Can I list my business if I work from home?</summary><div><p>Yes, if you meet customers in person, at your place or theirs. If they don't come to your home, hide the address and set the areas you serve. A business that only works online can't have a profile.</p></div></details><details><summary>How long until I show up on Google?</summary><div><p>There is no fixed time, and nobody can promise a position. A profile can show soon after Google verifies it. A new website often takes some weeks to be found and trusted.</p></div></details><details><summary>Should I buy reviews?</summary><div><p>No. Google removes fake reviews and can restrict the profile. Ask real customers instead, and reply to every review.</p></div></details></div>
  </div>
</section>

<section class="section white" aria-labelledby="l-us">
  <div class="wrap split">
    <div>
      <p class="eyebrow">If you'd like help</p>
      <h2 id="l-us">We're based in Navi Mumbai too</h2>
      <p class="lead">Proveo Studio builds fast websites for shops, clinics, coaching classes and local services, with page titles, a sitemap and Search Console set up as part of the job.</p>
    </div>
    <ul class="ticks">
      <li><a href="/register">A site you build yourself</a> with AI, in English, Marathi and Hindi</li>
      <li><a href="/websites">Business websites</a> with call, WhatsApp and directions buttons</li>
      <li><a href="/clinics">Clinic pages</a> with rates in Marathi, Hindi and English</li>
      <li><a href="/payments">Razorpay payments</a> for fees, deposits and orders</li>
    </ul>
  </div>
</section>

${closing("Website enquiry", "Website", "Need a site <em class=\"it\">for step four?</em>", "Tell us your business name, your area and what you do. We will reply with any questions, then a written quote.")}`,
};

export const CLINIC_BILL: HandPage = {
  path: "/clinics/maharashtra-bill", title: "Maharashtra Clinical Establishments Bill 2026: clinic guide", need: "Clinic page", staged: false, crumbs: [["Clinic pages", "/clinics"], ["Maharashtra clinic bill", "/clinics/maharashtra-bill"]], article: "Maharashtra Clinical Establishments Bill 2026: a guide for clinics",
  desc: "What Maharashtra's new clinic bill asks for: rates in Marathi, Hindi and English, itemised bills and registration. Not in force yet. What to get ready now.",
  body: `<section class="page-hero">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / <a href="/clinics">Clinic pages</a> / Maharashtra clinic bill</p>
    <p class="eyebrow">Guide for clinics</p>
    <h1 style="max-width:18ch">Maharashtra's clinic bill, <em class="it">in plain words.</em></h1>
    <p class="lead">The Maharashtra Clinical Establishments (Registration and Regulation) Bill, 2026 will ask private clinics to register, show their rates in three languages and give itemised bills. It is not in force yet. This is what it says and what you can get ready now.</p>
    <p class="muted" style="margin-top:18px">Last checked 25 December 2026. We update this page when the state announces a start date or rules.</p>
  </div>
</section>

<section class="section white" aria-labelledby="b-short">
  <div class="wrap">
    <div class="head"><div><p class="eyebrow">The short version</p><h2 id="b-short">Five questions, answered</h2></div></div>
    <div class="table-wrap" role="region" aria-label="The bill in short" tabindex="0">
      <table class="compare" style="min-width:0"><tbody><tr><th scope="row">Is it law yet?</th><td>Not in force. The Assembly passed it on 16 December 2026, and the Council is reported to have passed it on 17 December. It starts only when the state announces a date.</td></tr><tr><th scope="row">Who does it cover?</th><td>Private clinics, hospitals, nursing and maternity homes, day care centres, labs and diagnostic centres, across allopathy, ayurveda, homoeopathy, siddha and unani.</td></tr><tr><th scope="row">What must be shown?</th><td>Your rates, in Marathi, Hindi and English, at the clinic and on your website, along with your registration certificate.</td></tr><tr><th scope="row">What about bills?</th><td>No charge above the rates you show, and an itemised bill for the patient.</td></tr><tr><th scope="row">How long will clinics have?</th><td>Existing clinics get up to six months from the start date to apply for provisional registration. It can be sooner if you hold a registration that is due to expire.</td></tr></tbody></table>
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
    <div class="faq"><details><summary>Do I need a website for my clinic today?</summary><div><p>No rule from this bill applies yet. As passed, it asks for your rates on your website as well as at the clinic, so it is worth planning for one.</p></div></details><details><summary>Is a Practo or Justdial page enough?</summary><div><p>The bill speaks of the establishment's own website. The detailed rules are still to come, so we would not count on a listing alone.</p></div></details><details><summary>Does it apply to a single-doctor clinic?</summary><div><p>Yes. The bill covers clinics of any size in the private sector. The standards can differ by type of clinic once the state sets them.</p></div></details><details><summary>What happens to the 1949 nursing homes law?</summary><div><p>The new law would replace the Maharashtra Nursing Homes Registration Act, 1949 once it starts.</p></div></details><details><summary>Is this legal advice?</summary><div><p>No. It is a plain summary to help you plan. For a decision about your clinic, read the bill or ask a lawyer or your medical association.</p></div></details></div>
    <div class="actions" style="margin-top:40px"><a class="btn btn-primary" href="/clinics">See our clinic pages ${ARROW}</a><a class="btn btn-ghost" href="/design/clinic/neem">View a sample page</a></div>
  </div>
</section>

${closing("Clinic page enquiry", "Clinic page", "Want your rates <em class=\"it\">ready early?</em>", "Send us your clinic name and area. We will reply with a written quote for a page with your rates in three languages.")}`,
};

/** `api` is where the form goes: the interview site keeps the enquiries, beside its admin. "none" shows the last step and sends nothing. */
export const enquireBody = (api: string, test: boolean) => `<section class="page-hero enq" aria-labelledby="enq-h">
  <div class="aura aura-a" aria-hidden="true"></div>
  <div class="grid-bg" aria-hidden="true"></div>
  <div class="wrap enq-grid">
    <div class="enq-side">
      <p class="crumbs fade" style="--d:0ms"><a href="/">Home</a> / Enquire</p>
      <p class="eyebrow fade" style="--d:60ms">Start a project</p>
      <h1 id="enq-h"><span class="line"><span style="--d:120ms">Tell us what</span></span><span class="line"><span style="--d:230ms"><em class="it">you need.</em></span></span></h1>
      <p class="lead fade" style="--d:420ms">For bigger or custom work, or if you would rather not build it yourself. Fill this in and it comes straight to our inbox. We reply by email, usually with a few questions first, then a written quote.</p>
      <ol class="enq-next fade" style="--d:520ms">
        <li><b>We read it</b><span>Every enquiry is read by the people who will build your project.</span></li>
        <li><b>We reply with questions</b><span>Only what we need to price it properly.</span></li>
        <li><b>You get a written quote</b><span>The price, what's included and the date, before any work starts.</span></li>
      </ol>
      <p class="enq-alt fade" style="--d:620ms">Need a site for one small business? <a href="/register">Build it yourself</a>.<br>Prefer email? Write to <a href="mailto:support@proveo.in?subject=Enquiry%20from%20proveo.in">support@proveo.in</a>.</p>
    </div>
    <div class="enq-card fade" style="--d:300ms" data-spot>
      <form class="enq-form" data-enquiry data-api="${api}" novalidate>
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
          <div class="chips enq-chips"><button type="button" aria-pressed="false" data-need="Clinic page">Clinic page</button><button type="button" aria-pressed="false" data-need="Website">Website</button><button type="button" aria-pressed="false" data-need="Web app">Web app</button><button type="button" aria-pressed="false" data-need="Payments">Payments</button><button type="button" aria-pressed="false" data-need="Not sure yet">Not sure yet</button></div>
        </fieldset>
        <div class="field">
          <label for="f-message">Tell us about it</label>
          <textarea id="f-message" name="message" rows="5" maxlength="3000" required aria-describedby="e-message" placeholder="What your business does, what you'd like built, and any date you're working to."></textarea>
          <p class="err" id="e-message"></p>
        </div>
        <div class="hp" aria-hidden="true"><label for="f-site">Leave this empty</label><input id="f-site" name="company_site" type="text" tabindex="-1" autocomplete="off"></div>
        <p class="form-err" role="alert" hidden></p>
        <div class="enq-foot">
          <button class="btn btn-primary enq-send" type="submit" data-magnet><span class="enq-label">Send enquiry</span> ${ARROW}</button>
          <p class="enq-note">We use these details only to reply to you. <a href="/privacy">Privacy</a></p>
        </div>
      </form>
      <div class="enq-done" hidden tabindex="-1">
        <div class="enq-tick"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-16"/></svg></div>
        <h2>Thanks<span data-done-name></span>.</h2>
        <p>Your enquiry is with us. We'll reply to <b data-done-email></b>.</p>${test ? "<p>This is a test copy, so nothing was sent.</p>" : ""}
        <div class="actions"><a class="btn btn-ghost" href="/">Back to the home page</a></div>
      </div>
    </div>
  </div>
</section>`;
