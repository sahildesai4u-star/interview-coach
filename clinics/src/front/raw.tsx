import { memo, type CSSProperties } from "react";
const PLAIN: CSSProperties = { display: "contents" };
/** Ready-made HTML of ours, left alone by React so that motion.js may move things inside it. Kept with memo: React 19 writes the HTML
 *  again on every new render of the part around it, and what motion.js holds on to would be gone. */
export const Raw = memo(function Raw({ html }: { html: string }) { return <div style={PLAIN} dangerouslySetInnerHTML={{ __html: html }} />; });
/** What search engines and AI assistants read about a page. */
export const Ld = ({ graph }: { graph: object[] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
