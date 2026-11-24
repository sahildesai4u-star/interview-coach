/** Shown instantly while a page loads, so clicks always feel responsive. */
export default function PageLoading({ lines = 3 }: { lines?: number }) {
  return (
    <div className="mx-auto max-w-3xl animate-pulse space-y-5" aria-busy="true" aria-label="Loading">
      <div className="h-7 w-48 rounded-lg bg-line" />
      <div className="card space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="h-4 rounded bg-line" style={{ width: `${90 - i * 12}%` }} />
        ))}
      </div>
      <div className="card h-32" />
    </div>
  );
}
