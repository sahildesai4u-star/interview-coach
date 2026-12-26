import Link from "next/link";
import { BRAND, INTERVIEW, STUDIO, SUPPORT } from "@/lib/config";
import { SignOut } from "./sign-out";
import type { Session } from "@/lib/session";

export function Mark() {
  return <svg className="mark" viewBox="0 0 40 34" aria-hidden="true"><rect x="1" y="1" width="38" height="12" rx="2" fill="#ffc91f" stroke="#0b3ba7" strokeWidth="2" /><path d="M7 7h26" stroke="#0b3ba7" strokeWidth="3" strokeLinecap="round" /><path d="M4 13v20h32V13" fill="#fff" stroke="#0b3ba7" strokeWidth="2" /><path d="M5 14h30v3H5zM5 18.5h30v3H5z" fill="#2e7d6b" /></svg>;
}
export const Head = ({ who, children }: { who?: Session | null; children?: React.ReactNode }) => (
  <header className="head">
    <Link className="logo" href="/"><Mark />{BRAND}</Link>
    <nav aria-label="Main">{children}<a className="side" href={INTERVIEW}>Interview practice</a>{who ? <>{who.admin && <Link href="/desk">Approvals</Link>}<Link href="/my">My sites</Link><Link href="/my/security">Security</Link><SignOut /></> : who === null ? <Link href="/login">Sign in</Link> : null}</nav>
  </header>);
export const Foot = () => (
  <footer className="foot"><div>
    <p><Link className="logo" href="/"><Mark />{BRAND}</Link></p>
    <nav aria-label="More"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><a href={`mailto:${SUPPORT}`}>{SUPPORT}</a><Link href="/interest">Leave your name</Link><a href={STUDIO}>Proveo Studio</a><a href={INTERVIEW}>Interview practice</a></nav>
    <p className="small">Made by Proveo in Navi Mumbai. We build websites for small businesses. We don’t give medical or legal advice.</p>
  </div></footer>);
