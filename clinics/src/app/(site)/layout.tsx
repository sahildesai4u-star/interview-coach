import type { ReactNode } from "react";
import type { Viewport } from "next";
import "../fonts.css";
import "./site.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body style={{ margin: 0 }}>{children}</body></html>;
}
