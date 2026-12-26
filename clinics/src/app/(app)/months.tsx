"use client";
import { useState } from "react";
import { Front } from "@/components/front";
import { RichMini } from "@/components/mini";
import { richForKind } from "@/lib/rich";
const CASES = [
  { tab: "Autopay stays on", up: 1, title: "Your site stays open, month after month", text: "The first payment is taken when the free days end, and then once a month. Your bank tells you a day before each one." },
  { tab: "A payment fails", up: 1, title: "Your site stays open for 7 more days", text: "The bank tries again over the next 3 days. We write to you too, so a low balance for one day never closes your site." },
  { tab: "You stop Autopay", up: 0.1, title: "The shutter comes down when the paid days end", text: "People still see your name, address and phone number. We keep everything you made, and the site opens again the moment Autopay is back on." },
];
export function Months() {
  const [i, setI] = useState(0), c = CASES[i];
  return (
    <div className="months">
      <div><div className="seg" role="group" aria-label="What happens when">{CASES.map((x, n) => <button key={x.tab} type="button" aria-pressed={n === i} onClick={() => setI(n)}>{x.tab}</button>)}</div>
        <div aria-live="polite"><h3>{c.title}</h3><p>{c.text}</p></div></div>
      <Front name="Kadak Chai Room" up={c.up}><RichMini rich={richForKind("food", 0)} trade="food" line="Chai, coffee and something warm" first="See the menu" id="months" /></Front>
    </div>);
}
