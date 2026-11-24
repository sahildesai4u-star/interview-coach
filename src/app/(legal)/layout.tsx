export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <article className="card mx-auto max-w-3xl space-y-4 text-sm leading-relaxed [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      {children}
    </article>
  );
}
