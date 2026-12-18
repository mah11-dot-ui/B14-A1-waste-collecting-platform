"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f7f5ee", color: "#14231c" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
          <div style={{ maxWidth: 420 }}>
            <p style={{ fontSize: 72, margin: 0, fontWeight: 700, color: "rgba(15,61,46,0.12)" }}>500</p>
            <h1 style={{ fontSize: 26, margin: "0 0 8px" }}>Something went wrong.</h1>
            <p style={{ fontSize: 14, color: "#64716a", lineHeight: 1.6, margin: "0 0 24px" }}>
              A critical error occurred. Please reload the application or try again.
            </p>
            <button
              onClick={reset}
              style={{ background: "#0f3d2e", color: "#f7f5ee", border: 0, borderRadius: 999, padding: "12px 24px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
            >
              Try again
            </button>
            {error?.digest && <p style={{ marginTop: 16, fontSize: 11, color: "#a8a29e" }}>Error digest: {error.digest}</p>}
          </div>
        </div>
      </body>
    </html>
  );
}
