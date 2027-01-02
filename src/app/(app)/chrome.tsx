import Link from "@/components/link";
import { SUPPORT } from "@/lib/config";
import { SignOut } from "./sign-out";
import type { Session } from "@/lib/session";

/** Proveo's own sign, the same as on the front pages. */
export function Mark() {
  return <span className="wordmark" aria-label="Proveo Studio"><span aria-hidden="true">prove<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14.5" fill="none" stroke="#ffffff4d" strokeWidth="7" /><circle cx="20" cy="20" r="14.5" fill="none" stroke="#3ee6a8" strokeWidth="7" strokeLinecap="round" strokeDasharray="68 91" transform="rotate(-90 20 20)" /></svg></span><i aria-hidden="true">Studio</i></span>;
}
/** Leaves a mark in this browser, so that the ready-made front pages can say "My sites" instead of "Sign in". It opens nothing by itself. */
const KNOWN = 'try{localStorage.setItem("proveo-owner","1")}catch(e){}';
export const Head = ({ who, children }: { who?: Session | null; children?: React.ReactNode }) => (
  <header className="head">
    <Link className="logo" href="/"><Mark /></Link>
    <nav aria-label="Main">{children}{who ? <>{who.admin && <Link href="/desk">Approvals</Link>}<Link href="/my">My sites</Link><Link href="/my/security">Security</Link><SignOut /><script dangerouslySetInnerHTML={{ __html: KNOWN }} /></> : who === null ? <Link href="/login">Sign in</Link> : null}</nav>
  </header>);
export const Foot = () => (
  <footer className="foot"><div>
    <p><Link className="logo" href="/"><Mark /></Link></p>
    <nav aria-label="More"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><a href={`mailto:${SUPPORT}`}>{SUPPORT}</a><Link href="/enquire">Have us build something</Link></nav>
    <p className="small">Made by Proveo in Navi Mumbai. We build websites for small businesses. We don’t give medical or legal advice.</p>
  </div></footer>);
