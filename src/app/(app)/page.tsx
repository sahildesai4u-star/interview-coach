import Link from "next/link";
import { connection } from "next/server";
import { session } from "@/lib/session";
import { settings } from "@/lib/clinics";
import { ROOT, SUPPORT, TEST } from "@/lib/config";
import { Foot, Head } from "./chrome";
import { Hero } from "./hero";
import { Months } from "./months";
import { WorldsRow } from "./worlds-row";

const RATES = [["First consultation", "पहिली तपासणी", "पहली जाँच", 400], ["Follow-up in 7 days", "7 दिवसांत पुन्हा तपासणी", "7 दिन में दोबारा जाँच", 200], ["ECG", "ईसीजी", "ईसीजी", 350], ["Dressing", "ड्रेसिंग", "ड्रेसिंग", 150], ["Sugar test", "साखर चाचणी", "शुगर टेस्ट", 60]] as const;

export default async function Home() {
  await connection();
  const [who, s] = await Promise.all([session(), settings()]);
  const price = s.priceSet || TEST ? `₹${s.priceInr.toLocaleString("en-IN")} a month` : null;
  return (<>
    <Head who={who} />
    <main className="home">
      <Hero root={ROOT} />

      <section className="band white"><div className="in">
        <h2>From your rate card to a live site</h2>
        <ol className="steps">
          <li><h3>You apply</h3><p>Clinic’s name, the doctor, the area and a phone number. No payment details.</p></li>
          <li><h3>AI builds it</h3><p>Give your Google Maps link, a photo of your rate board or a few lines. You watch the site being made, then change anything by asking or by hand.</p></li>
          <li><h3>A person checks it</h3><p>Someone at Proveo looks at every clinic and every word before patients can see it.</p></li>
          <li><h3>14 free days</h3><p>Your site opens at its own address. Turn on Autopay before the free days end to keep it open.</p></li>
        </ol>
      </div></section>

      <section className="band"><div className="in card-board">
        <div className="papercard" role="img" aria-label="A handwritten rate card"><b>Rates</b><p>First visit <i>400</i></p><p>Again within 7 days <i>200</i></p><p>ECG <i>350</i></p><p>Dressing <i>150</i></p><p>Sugar test <i>60</i></p></div>
        <div><h2>Photograph your rate board. Get a rate list in three languages.</h2><p>Patients can search it on the phone, and you can print it for the wall. Every price read from a photo waits for your tick, so a wrong number never goes up by itself.</p></div>
        <ul className="ratewall" aria-label="Example rate list">{RATES.map(([en, mr, hi, p]) => <li key={en}><div><b>{en}</b><span lang="mr">{mr}</span><span lang="hi">{hi}</span></div><strong>₹{p}</strong></li>)}</ul>
      </div></section>

      <section className="band blue" id="designs"><div className="in">
        <h2>Twelve designs, drawn for clinics here</h2><p className="lead">AI picks the one that suits your clinic, and you can change it with a tap. Each one moves, and has a day and an evening. Then choose your colours, your lettering, your photos and the order of the page.</p>
        <WorldsRow />
      </div></section>

      <section className="band"><div className="in wapitch">
        <div><h2>A patient asks. You tap once.</h2><p>Each request reaches one WhatsApp number that you choose, the doctor’s or the front desk’s. Confirm it, offer another time or say that you’ll call. The patient gets your answer on WhatsApp too.</p><p>Not on WhatsApp? The request comes by email, and patients can always ask for a phone call.</p></div>
        <div className="bubbles" role="img" aria-label="Example: a clinic confirms a request with one tap, and the patient is told."><p><b>To the clinic</b>Meera Namuna has asked for Monday, 10:30 am.<span>Confirm</span><span>Another time</span><span>We will call</span></p><p className="to"><b>To the patient</b>Sunrise Clinic has confirmed your visit on Monday at 10:30 am.</p></div>
      </div></section>

      <section className="band white"><div className="in">
        <h2>Open for as long as Autopay is on</h2>
        <p className="lead">{price ? <>{price}{s.priceSet ? "" : " (a test price, not decided yet)"}, from the 15th day. </> : "You see the monthly price before you turn anything on. "}You approve it once in your UPI app or with a card, and you can stop it any time.</p>
        <Months />
      </div></section>

      <section className="band"><div className="in leave">
        <div><h2>What we leave out, and why</h2><p>India’s medical council tightened its advertising rules in October 2026. A clinic may inform patients. It may not praise itself.</p></div>
        <dl>
          <div><dt>Patient reviews</dt><dd>Not allowed on a doctor’s site, even with the patient’s consent. Your site can link to your page on Google.</dd></div>
          <div><dt>“Best”, “No. 1” and promises of a cure</dt><dd>The builder stops these words in all three languages.</dd></div>
          <div><dt>Offers and free check-ups</dt><dd>Your normal rates are welcome. Discounts are not.</dd></div>
          <div><dt>Questions about an illness</dt><dd>Patients leave a name, a number and a time. There is no box for symptoms, so no health details are collected.</dd></div>
        </dl>
      </div></section>

      <section className="band white"><div className="in faq">
        <h2>Questions clinics ask</h2>
        <div>
          <details><summary>Do I have to have a website by law?</summary><p>No. Maharashtra passed a clinic bill in December 2026 that asks for a rate list to be shown, but it is not in force yet. A website is a useful place for the list. It is not compulsory.</p></details>
          <details><summary>Can I use my own domain, like drmehta.in?</summary><p>For now every clinic gets an address under {ROOT}. Using a domain that you already own is planned next.</p></details>
          <details><summary>What if AI gets something wrong?</summary><p>It may only use what you tell it, and it asks when something is missing. Prices from a photo need your tick, and qualifications and registration numbers must be ones you gave. Then you check the site, and so do we.</p></details>
          <details><summary>Can I change my rates later?</summary><p>Yes, any time. Changes to rates, hours, the notice line and the design go live at once. New wording, a new photo or a new doctor is checked first.</p></details>
          <details><summary>Do you ask for a card during the free days?</summary><p>No. If you do nothing, the site pauses when the free days end and you owe nothing.</p></details>
          <details><summary>How do I sign in?</summary><p>With Google, or with a code we send to your email. There is no password. You can add an authenticator app as a second step.</p></details>
          <details><summary>Can AI copy my details from Google Maps?</summary><p>Paste your link and we show what Google lists: phone, address, timings and website. You tick what is right. Google doesn’t allow its photos and reviews to be copied, so you add your own photos.</p></details>
          <details><summary>Who can see the requests patients send?</summary><p>Only your clinic. They are deleted after 90 days. If you use WhatsApp, the messages also pass through WhatsApp.</p></details>
        </div>
      </div></section>

      <section className="band blue last"><div className="in"><h2>See your clinic’s name on the board</h2><Link className="btn yellow" href="/start">Apply for your site</Link><p>Questions? Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a></p></div></section>
    </main>
    <Foot />
  </>);
}
