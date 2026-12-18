import Link from "next/link";
import { Leaf, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Logo } from "@/components/brand";
import { Year } from "@/components/year";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Form side */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-xs font-semibold text-muted hover:text-forest">← Back to site</Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <p className="text-center text-[11px] text-muted">© <Year /> EcoCollect · Dhaka, Bangladesh</p>
      </div>

      {/* Decorative side */}
      <div className="relative hidden overflow-hidden bg-forest text-cream lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-lime/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-leaf/25 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(#f7f5ee 1px, transparent 1px)", backgroundSize: "22px 22px" }} />

        <div className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-lime">
          <Sparkles className="h-4 w-4" /> Smart waste collection
        </div>

        <div className="relative">
          <h2 className="max-w-lg font-display text-4xl font-bold leading-[1.12]">
            Every bottle you hand over is a small vote for a <span className="italic text-lime">cleaner city</span>.
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-cream/55">
            Track pickups from request to recycling, pay only for the weight you actually produce,
            and see the recyclable / non-recyclable breakdown for every category.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: Truck, label: "Doorstep pickup" },
              { icon: ShieldCheck, label: "Verified payments" },
              { icon: Leaf, label: "Real recycling" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-cream/10 bg-cream/[0.04] p-3.5">
                <item.icon className="h-4 w-4 text-lime" />
                <p className="mt-2.5 text-[11px] font-semibold leading-snug text-cream/75">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-[11px] text-cream/40">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-xs font-bold text-forest">AK</span>
          <p>&ldquo;The first time I saw the actual recycling weights, I realized how much I was throwing away.&rdquo; - Ayesha, Dhanmondi</p>
        </div>
      </div>
    </div>
  );
}
