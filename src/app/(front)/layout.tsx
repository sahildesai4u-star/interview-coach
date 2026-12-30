import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "../fonts.css";
import "../letters.css";
import "../rich-move.css";
import "@/front/faces.css";
import "@/front/studio.css";
import "@/front/front.css";
import { APP_HOST, BADGE_ROOM, BRAND, TEST } from "@/lib/config";
import { TestCorner } from "@/front/test-corner";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07090e" };
const tags = { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, bing: process.env.BING_SITE_TAG };
export const metadata: Metadata = {
  metadataBase: new URL(`https://${APP_HOST}`),
  title: { default: `Websites for small businesses | ${BRAND}`, template: `%s | ${BRAND}` },
  description: "Websites for small businesses in English, Marathi and Hindi. Build yours with AI, or have us build it.",
  openGraph: { type: "website", siteName: BRAND, locale: "en_IN", images: [{ url: "/front/img/og.png", width: 1200, height: 630, alt: "Proveo Studio: the part of your business people see first." }] },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.svg" },
  ...(tags.google || tags.bing ? { verification: { ...(tags.google ? { google: tags.google } : {}), ...(tags.bing ? { other: { "msvalidate.01": tags.bing } } : {}) } } : {}),
  ...(TEST ? { robots: { index: false, follow: false } } : {}),
};
// Before the first paint: make room for the opening screen that opens out (class xp; not for people who ask for less motion, nor on very
// small phones), cover the page if it opens under a liquid wipe, or hide the stage's words if the panel is about to sweep across.
const FIRST = "try{var r=matchMedia('(prefers-reduced-motion: reduce)').matches,d=document.documentElement,w=sessionStorage.getItem('studio-wipe'),s=sessionStorage.getItem('studio-sweep');if(!r&&Math.max(screen.width,screen.height)>=660)d.classList.add('xp');if(!r&&w&&Date.now()-+w<4000)d.classList.add('wiping');if(!r&&s&&matchMedia('(min-width: 1024px)').matches&&Date.now()-JSON.parse(s).at<4000)d.classList.add('sweeping')}catch(e){}";
export default function FrontLayout({ children }: { children: ReactNode }) {
  return (<html lang="en-IN" suppressHydrationWarning>
    <head>
      <link rel="preload" href="/front/fonts/mona-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" href="/front/fonts/instrument-italic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      <script src={`/front/motion.js?v=${process.env.MOTION_V}`} defer />
    </head>
    <body className={BADGE_ROOM}>{children}{TEST && <TestCorner />}</body>
  </html>);
}
