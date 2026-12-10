"use client";

/** The last resort, when even the frame of the site failed: plain, with its own styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f4f4f1", color: "#0a0a0a" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "120px 24px" }}>
          <p style={{ letterSpacing: "0.12em", textTransform: "uppercase", fontSize: 12, color: "#6b6b66" }}>Wim Hof Center</p>
          <h1 style={{ fontSize: 40, lineHeight: 1.1, fontWeight: 400 }}>This page did not load.</h1>
          <p style={{ color: "#6b6b66", lineHeight: 1.6 }}>Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ marginTop: 24, padding: "14px 24px", border: 0, borderRadius: 999, background: "#0a0a0a", color: "#fff", fontSize: 15, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
