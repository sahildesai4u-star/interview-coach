import type { CSSProperties } from "react";
const PLAIN: CSSProperties = { display: "contents" };
/** Ready-made HTML of ours, left alone by React so that motion.js may move things inside it. */
export const Raw = ({ html }: { html: string }) => <div style={PLAIN} dangerouslySetInnerHTML={{ __html: html }} />;
/** What search engines and AI assistants read about a page. */
export const Ld = ({ graph }: { graph: object[] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
