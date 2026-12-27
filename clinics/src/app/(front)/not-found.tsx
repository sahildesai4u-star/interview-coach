import type { Metadata } from "next";
import { Shell } from "@/front/shell";
export const metadata: Metadata = { title: "There is no page here", robots: { index: false } };
export default function Missing() {
  return (<Shell at=""><section className="section formpage"><div className="wrap"><p className="eyebrow">Page not found</p><h1>There is no <em className="it">page here.</em></h1><p className="lead">The address may be mistyped, or the page has moved.</p><div className="actions"><a className="btn btn-primary" href="/">Go to the front page</a><a className="btn btn-ghost" href="/#samples">See the samples</a></div></div></section></Shell>);
}
