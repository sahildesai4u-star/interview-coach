import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "../fonts.css";
import "../letters.css";
import "../scenes.css";
import "../rich-move.css";
import "@/front/faces.css";
import "./app.css";
import "./skin.css";
import { APP_HOST, BADGE_ROOM, BRAND, TEST } from "@/lib/config";
import { TestStrip } from "./test-strip";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07090e" };
export const metadata: Metadata = {
  metadataBase: new URL(`https://${APP_HOST}`),
  title: { default: `A website for your small business, at its own address | ${BRAND}`, template: `%s | ${BRAND}` },
  description: "For clinics, salons, classes, cafes, gyms, shops and home services in India. AI builds your site in English, Marathi and Hindi, a person checks it, and 14 free days start when you turn it on.",
  openGraph: { type: "website", siteName: BRAND, locale: "en_IN" },
  icons: { icon: "/favicon.svg" }, ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.BING_SITE_TAG ? { verification: { ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}), ...(process.env.BING_SITE_TAG ? { other: { "msvalidate.01": process.env.BING_SITE_TAG } } : {}) } } : {}), ...(TEST ? { robots: { index: false, follow: false } } : {}),
};
export default function AppLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className={BADGE_ROOM}>{TEST && <TestStrip />}{children}</body></html>;
}
