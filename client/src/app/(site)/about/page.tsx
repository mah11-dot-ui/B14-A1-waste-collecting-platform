import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, HeartHandshake, Leaf, Recycle, ShieldCheck, Sparkles, Truck, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description: "EcoCollect connects households, businesses, operators and recycling centers to close the loop on waste in Bangladesh.",
};

const values = [
  { icon: ShieldCheck, title: "Honesty over greenwash", text: "Real weights, real fees, real recycling records. Nothing is marked recycled without a record." },
  { icon: Users, title: "Dignified work", text: "Operators get a clear schedule, fair tracking and tools - not invisible labour." },
  { icon: Recycle, title: "Circular first", text: "We design every flow around keeping materials in use for as long as possible." },
  { icon: HeartHandshake, title: "Community rooted", text: "Local areas, local operators, local recycling partners - impact close to home." },
];

const roles = [
  { icon: Users, role: "Customers", text: "Request pickups, track requests, pay securely and see exactly what happened to their waste." },
  { icon: Truck, role: "Operators", text: "Manage assigned pickups: confirm schedules, record actual weights and process recycling." },
  { icon: BadgeCheck, role: "Administrators", text: "Curate categories, areas and operators, approve requests and watch the whole system stay healthy." },
];

export default function AboutPage() {
  return (
    <div>
      {/* Intro */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-lime/25 blur-3xl" />
        <div className="container-x relative grid gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-24">
          <div>
            <span className="eyebrow">About EcoCollect</span>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.08] text-ink sm:text-5xl lg:text-[3.4rem]">
              Waste is only <span className="italic text-moss">misplaced</span> resources.
            </h1>
            <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted">
              EcoCollect is a smart waste collection and recycling platform built for Bangladesh.
              We connect households and businesses with trained operators and verified recycling
              centers - with every step tracked, every kilogram weighed and every taka transparent.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
                Join the platform <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="inline-flex h-11 items-center rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:border-forest hover:bg-forest/5">
                Explore services
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="grain absolute inset-x-6 top-6 h-full rounded-[2.5rem] bg-lime/50" aria-hidden />
            <div className="relative overflow-hidden rounded-[2.5rem] bg-forest p-8 text-cream">
              <Leaf className="h-8 w-8 text-lime" />
              <p className="mt-6 font-display text-2xl font-bold leading-snug">
                &ldquo;The city doesn&apos;t need more waste. It needs better loops.&rdquo;
              </p>
              <p className="mt-4 text-xs text-cream/50">The idea behind EcoCollect</p>
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-cream/10 pt-6">
                {[
                  { value: "3", label: "user roles" },
                  { value: "9", label: "request states" },
                  { value: "100%", label: "server-side fees" },
                  { value: "2", label: "processing states" },
                ].map((s) => (
                  <div key={s.label}>
                    <p className="font-display text-2xl font-bold text-lime">{s.value}</p>
                    <p className="text-[11px] uppercase tracking-wide text-cream/50">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="container-x py-10">
        <div className="grid gap-10 rounded-[2.5rem] border border-line bg-white/60 p-7 sm:p-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="eyebrow">Our mission</span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink">
              Make responsible disposal the <span className="italic text-moss">easy</span> option.
            </h2>
          </div>
          <div className="space-y-5 text-sm leading-relaxed text-muted">
            <p>
              In most cities, waste disappears the moment a truck takes it - which is exactly why
              nothing changes. We wanted to build the opposite: a platform where the journey is
              visible, from the doorstep to the recycling center.
            </p>
            <p>
              Customers see the weight, the fee and the recycling outcome. Operators get a
              structured queue instead of chaos. Admins get real data - not estimates - to make
              pricing and area decisions with.
            </p>
            <p>
              The result is a three-sided marketplace where doing the right thing is also the
              most convenient thing.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="container-x py-16">
        <div className="max-w-xl">
          <span className="eyebrow">What we believe</span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">Values that survive contact with reality.</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => (
            <div key={v.title} className="rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-soft text-forest"><v.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{v.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Three roles */}
      <section className="relative overflow-hidden bg-forest py-16 text-cream">
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-leaf/20 blur-3xl" />
        <div className="container-x relative">
          <div className="max-w-xl">
            <span className="eyebrow !text-lime before:!bg-lime">One platform, three roles</span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">Everyone gets exactly what they need.</h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {roles.map((r) => (
              <div key={r.role} className="rounded-3xl border border-cream/10 bg-cream/[0.04] p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime/15 text-lime"><r.icon className="h-5 w-5" /></span>
                <h3 className="mt-4 font-display text-lg font-bold">{r.role}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-cream/55">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x py-16">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-lime-soft px-6 py-12 text-center sm:px-12">
          <Sparkles className="mx-auto h-7 w-7 text-moss" />
          <h2 className="mt-3 font-display text-3xl font-bold text-forest">Start where you are.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-forest/60">One bag of properly sorted waste is already a contribution. Book a pickup and we&apos;ll take it from there.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
              Create an account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/waste-categories" className="inline-flex h-11 items-center rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:bg-white/50">
              See what we collect
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
