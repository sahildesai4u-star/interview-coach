"use client";
import { useEffect } from "react";
/** Stands on every sample page, always in view, and catches the buttons that would dial a made-up number. */
export function SampleBar({ name, trade }: { name: string; trade: string }) {
  useEffect(() => { const on = (e: MouseEvent) => { const a = (e.target as Element).closest?.("a[href^='tel:'],a[href^='https://wa.me'],a[href*='google.']") as HTMLAnchorElement | null; if (!a) return; e.preventDefault(); const b = document.getElementById("samplebar"); if (b) { b.dataset.said = "1"; b.querySelector("span")!.textContent = "On a real site this button calls, opens WhatsApp or opens the map. Here the number is made up."; } }; document.addEventListener("click", on, true); return () => document.removeEventListener("click", on, true); }, []);
  return <div className="rich samplewrap"><div className="samplebar" id="samplebar" role="note"><span>{`Sample by Proveo. ${name} is a made-up ${trade === "other" ? "business" : trade === "home" ? "repair service" : trade === "food" ? "cafe" : trade === "classes" ? "tuition class" : trade === "gym" ? "studio" : trade}. Its people, prices and address are invented, and nothing here is booked or sent.`}</span></div></div>;
}
