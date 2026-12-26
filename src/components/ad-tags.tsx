"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Meta Pixel and Google tag (Analytics / Ads). Both stay off until their IDs are set in Vercel:
// NEXT_PUBLIC_META_PIXEL_ID, NEXT_PUBLIC_GTAG_ID (G-… or AW-…; a second ID can go in NEXT_PUBLIC_GTAG_ID_2).
// Never loaded on admin, employer or interview pages.
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
const GTAG = process.env.NEXT_PUBLIC_GTAG_ID?.trim();
const GTAG2 = process.env.NEXT_PUBLIC_GTAG_ID_2?.trim();
const SKIP = /^\/(admin|employers|interview\/|test\/|tests\/|v\/)/;

type Win = Window & { fbq?: (...a: unknown[]) => void };

export default function AdTags() {
  const path = usePathname() || "/";
  const first = useRef(true);

  // The pixel counts the first page itself; count later client-side page changes here.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (SKIP.test(path)) return;
    try { (window as Win).fbq?.("track", "PageView"); } catch { /* blocked */ }
  }, [path]);

  if ((!PIXEL && !GTAG) || SKIP.test(path)) return null;
  const safe = (v: string) => v.replace(/[^A-Za-z0-9_-]/g, "");
  return (
    <>
      {PIXEL && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${safe(PIXEL)}');fbq('track','PageView');`}
        </Script>
      )}
      {GTAG && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${safe(GTAG)}`} strategy="afterInteractive" />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${safe(GTAG)}');${GTAG2 ? `gtag('config','${safe(GTAG2)}');` : ""}`}
          </Script>
        </>
      )}
    </>
  );
}
