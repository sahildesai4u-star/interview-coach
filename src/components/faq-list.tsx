/** Short questions with direct answers. The same list feeds the page's structured data, so the two always match. */
export default function FaqList({ items }: { items: [question: string, answer: string][] }) {
  return (
    <div className="border-t border-ink/15">
      {items.map(([q, a]) => (
        <details key={q} className="faq group border-b border-ink/15 py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold">
            <h3 className="text-lg font-semibold">{q}</h3>
            <svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 4v12M4 10h12" /></svg>
          </summary>
          <p className="mt-3 max-w-[68ch] text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
