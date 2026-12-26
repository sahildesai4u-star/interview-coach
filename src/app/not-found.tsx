import Link from "next/link";

export const metadata = { title: "Page not found · Proveo", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-16">
      <p className="hand -rotate-1 text-xl text-pen">this one&apos;s off the sheet</p>
      <h1 className="mt-3 text-[2.6rem] sm:text-[3.4rem]">We couldn&apos;t find that page.</h1>
      <p className="mt-5 max-w-[52ch] text-[1.1rem] text-muted">The link may be old or mistyped, or the page may belong to another account. Nothing you saved is lost.</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="btn-primary !px-6 !py-3 !text-base">Go to the home page</Link>
        <Link href="/interview-questions" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">Interview questions by role</Link>
        <Link href="/contact" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">Contact us</Link>
      </div>
    </div>
  );
}
