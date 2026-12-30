import type { ReactNode } from "react";
import type { Viewport } from "next";
import "../fonts.css";
import "./site.css";
import { BADGE_ROOM } from "@/lib/config";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className={BADGE_ROOM} style={{ margin: 0 }}>{children}</body></html>;
}
