import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/config";

/** The public way to reach us: the support email if one is set, otherwise the Help page. */
export function ContactLink() {
  if (SUPPORT_EMAIL) {
    return <a className="text-brand underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;
  }
  return <Link className="text-brand underline" href="/support">our Help page</Link>;
}
