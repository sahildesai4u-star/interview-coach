"use client";
import { None, Page, Sheet } from "@/components/admin/ui";
/** One page failed. The tabs and the menu keep working around it. */
export default function Failed({ reset }: { reset: () => void }) {
  return <Page title="This page didn't load"><Sheet><None title="Nothing was changed">Try again, and if it stays like this, look under Health and errors.</None><div className="acts" style={{ padding: "0 22px 22px" }}><button type="button" className="btn main" onClick={reset}>Try again</button></div></Sheet></Page>;
}
