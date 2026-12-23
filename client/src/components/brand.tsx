import Link from "next/link";
import { cn } from "@/lib/utils";

/** EcoCollect brand mark: a leaf inside a soft forest tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-lime shadow-[0_8px_20px_-10px_rgba(15,61,46,0.7)]", className)}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 19C5 11 10.5 5.5 19 5c-.5 8.5-6 14-14 14Z" fill="currentColor" stroke="none" opacity="0.9" />
        <path d="M5 19c2.5-5 6-8.5 10.5-10.5" stroke="#0f3d2e" strokeWidth="1.4" />
      </svg>
    </span>
  );
}

export function Logo({ dark = false, className, href = "/", onClick }: { dark?: boolean; className?: string; href?: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className={cn("font-display text-[1.35rem] font-bold leading-none tracking-tight", dark ? "text-cream" : "text-ink")}>
        Eco<span className={dark ? "text-lime" : "text-moss"}>Collect</span>
      </span>
    </Link>
  );
}
