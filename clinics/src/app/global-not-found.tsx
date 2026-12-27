import type { Metadata } from "next";
export const metadata: Metadata = { title: "There is no page here", robots: { index: false } };
/** For an address that matches nothing. Customers' own sites show it too, so it carries no name, and "/" is the front page of whichever site it is on. */
export default function Missing() {
  return (<html lang="en-IN"><body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#07090e", color: "#fff", font: "400 18px/1.5 system-ui, sans-serif" }}>
    <main style={{ padding: 24, maxWidth: 480 }}><h1 style={{ fontSize: 40, lineHeight: 1.1, letterSpacing: "-.03em", margin: "0 0 12px" }}>There is no page here</h1><p style={{ margin: "0 0 28px", color: "#aab3c4" }}>The address may be mistyped, or the page has moved.</p><a href="/" style={{ display: "inline-block", background: "#3ee6a8", color: "#04150f", fontWeight: 600, textDecoration: "none", padding: "14px 22px", borderRadius: 11 }}>Go to the front page</a></main>
  </body></html>);
}
