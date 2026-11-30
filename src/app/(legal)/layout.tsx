export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-[28px] border border-line bg-white p-7 text-[15px] leading-relaxed shadow-[0_20px_60px_-35px_rgba(49,46,129,0.3)] sm:p-12 [&_a]:text-brand [&_h1]:font-serif [&_h1]:text-4xl [&_h1]:font-extrabold [&_h1]:tracking-tight [&_h2]:mt-8 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-ink/85">
      {children}
    </article>
  );
}
