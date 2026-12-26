import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "../fonts.css";
import "../letters.css";
import "../scenes.css";
import "./app.css";
import { APP_HOST, BRAND, TEST } from "@/lib/config";
import { TestStrip } from "./test-strip";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b3ba7" };
export const metadata: Metadata = {
  metadataBase: new URL(`https://${APP_HOST}`),
  title: { default: `${BRAND}: a website for your clinic, at its own address`, template: `%s | ${BRAND}` },
  description: "Your clinic’s rate list, timings and doctors in English, Marathi and Hindi, at your own address. AI builds it from what you tell it, a person checks it, and the first 14 days are free.",
  icons: { icon: "/favicon.svg" }, ...(TEST ? { robots: { index: false, follow: false } } : {}),
};
export default function AppLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{TEST && <TestStrip />}{children}</body></html>;
}
