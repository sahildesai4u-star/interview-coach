import Link from "next/link";
import { None, Page, Sheet } from "@/components/admin/ui";
export default function Missing() {
  return <Page title="This isn't here"><Sheet><None title="It may have been deleted, or the link is old">Look for it with the search box on top, or go back to <Link className="link" href="/admin">Interviews</Link> or <Link className="link" href="/admin/websites">Websites</Link>.</None></Sheet></Page>;
}
