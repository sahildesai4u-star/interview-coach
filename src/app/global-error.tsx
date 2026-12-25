"use client";

// Last resort: the whole page frame failed, so this brings its own styles.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#eef1f5", color: "#14213d", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, padding: 24 }}>
          <title>Something went wrong · Proveo</title>
          <h1 style={{ fontSize: 36, lineHeight: 1.05, margin: 0 }}>Proveo didn&apos;t load.</h1>
          <p style={{ fontSize: 18, lineHeight: 1.5, color: "#59647a" }}>Your answers, scores and payments are saved. Please try again in a moment.</p>
          <button type="button" onClick={reset} style={{ border: 0, borderRadius: 10, background: "#14213d", color: "#fff", padding: "12px 24px", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
