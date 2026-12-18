"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Leaf, RefreshCcw, TriangleAlert } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="relative w-full max-w-lg text-center">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-clay/15 blur-3xl" />
        <p className="relative font-display text-[7rem] font-bold leading-none text-forest/10 sm:text-[9rem]">500</p>
        <div className="-mt-14 flex justify-center sm:-mt-20">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-clay text-white shadow-xl"><TriangleAlert className="h-7 w-7" /></span>
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">Something clogged the pipeline.</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          An unexpected error occurred while loading this page. You can try again - if it keeps happening, the API might be offline.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <button onClick={reset} className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
            <RefreshCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:bg-forest/5">
            <Leaf className="h-4 w-4" /> Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
