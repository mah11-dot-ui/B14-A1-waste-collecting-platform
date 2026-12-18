import Link from "next/link";
import { Leaf, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="relative w-full max-w-lg text-center">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-lime/30 blur-3xl" />
        <p className="relative font-display text-[7rem] font-bold leading-none text-forest/10 sm:text-[9rem]">404</p>
        <div className="-mt-14 flex justify-center sm:-mt-20">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest text-lime shadow-xl"><SearchX className="h-7 w-7" /></span>
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">This page went to the landfill.</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          The page you are looking for was moved, removed or never existed. Let&apos;s get you back to something useful.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
            <Leaf className="h-4 w-4" /> Back to home
          </Link>
          <Link href="/waste-categories" className="inline-flex h-11 items-center rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:bg-forest/5">
            Browse categories
          </Link>
        </div>
      </div>
    </div>
  );
}
