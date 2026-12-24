"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Coins,
  Leaf,
  MapPin,
  Quote,
  Recycle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wallet,
} from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Category } from "@/lib/types";
import { BDT, categoryEmoji, cn, compactNumber } from "@/lib/utils";
import { buttonClasses, Skeleton } from "@/components/ui";
import { Reveal } from "@/components/site/motion";

const HERO_IMAGE = "/images/hero-illustration.svg";
const AWARENESS_IMAGE = "/images/recycling-awareness.svg";

interface PublicStats {
  totalRequests: number;
  totalCustomers: number;
  activeCategories: number;
  activeAreas: number;
  totalWaste: number;
}

/* --------------------------------- Sections -------------------------------- */

function Hero({ pickupHref, stats }: { pickupHref: string; stats: PublicStats | null }) {
  return (
    <section className="relative overflow-hidden">
      {/* ambient shapes */}
      <div className="pointer-events-none absolute -right-40 -top-24 h-[28rem] w-[28rem] rounded-full bg-lime/25 blur-3xl" />
      <div className="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-leaf/10 blur-3xl" />

      <div className="container-x relative grid items-center gap-14 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <Reveal className="relative z-10 min-w-0">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-forest/10 bg-white/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase leading-snug tracking-[0.14em] text-moss shadow-sm sm:text-[11px]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" /> Smart waste collection &amp; recycling
          </span>

          <h1 className="mt-6 font-display text-[2.3rem] font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Give your waste
            <br />
            a <span className="relative inline-block text-moss">second life
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 220 12" fill="none" preserveAspectRatio="none" aria-hidden>
                <path d="M3 9c50-7 150-7 214-3" stroke="#c8e86b" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            Request a pickup in minutes, track every step from approval to recycling, and pay only
            for what is actually collected. Cleaner streets start at your doorstep.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={pickupHref} className={buttonClasses("primary", "lg", "group")}>
              Request Waste Pickup
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/services" className={buttonClasses("outline", "lg")}>
              Explore Services
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            {[
              { value: stats ? `${stats.activeCategories}` : "—", label: "waste streams" },
              { value: stats ? compactNumber(stats.totalWaste) : "—", label: "kg handled" },
              { value: stats ? `${stats.activeAreas}` : "—", label: "service areas" },
            ].map((item) => (
              <div key={item.label} className="flex min-w-0 items-baseline gap-2">
                <span className="min-w-0 break-words font-display text-2xl font-bold text-forest">{item.value}</span>
                <span className="text-xs font-medium uppercase tracking-wide text-muted">{item.label}</span>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Illustration */}
        <Reveal delay={0.15} className="relative mx-auto w-full max-w-[34rem] min-w-0 lg:max-w-none">
          <div className="absolute inset-6 -rotate-3 rounded-[2.8rem] bg-lime/50" aria-hidden />
          <div className="grain relative overflow-hidden rounded-[2.5rem] border border-forest/10 bg-sand shadow-[0_30px_80px_-40px_rgba(15,61,46,0.5)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_IMAGE}
              alt="Illustration of waste sorting and recycling"
              width={900}
              height={720}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="floaty absolute -left-3 top-8 flex items-center gap-2.5 rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:-left-6">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-soft text-forest"><Truck className="h-4 w-4" /></span>
            <div className="text-[11px] leading-tight">
              <p className="font-bold text-ink">Pickup scheduled</p>
              <p className="text-muted">Tomorrow · 9–11 AM</p>
            </div>
          </div>

          <div className="floaty-slow absolute -right-2 bottom-8 flex items-center gap-2.5 rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:-right-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-4 w-4" /></span>
            <div className="text-[11px] leading-tight">
              <p className="font-bold text-ink">18.4 kg recycled</p>
              <p className="text-muted">Verified by operator</p>
            </div>
          </div>
        </Reveal>
      </div>

      {/* marquee strip */}
      <div className="relative border-y border-line bg-white/45 py-4">
        <div className="marquee-track items-center gap-10 text-[13px] font-semibold uppercase tracking-[0.22em] text-forest/45">
          {[...Array(2)].map((_, copy) => (
            <div key={copy} className="flex items-center gap-10">
              {["Plastic", "Paper", "Glass", "Metal", "Organic", "E-Waste", "Compost", "Recycle"].map((word) => (
                <span key={word} className="flex items-center gap-10">
                  {word} <Leaf className="h-3.5 w-3.5 text-moss/40" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoriesSection({ categories, loading, error, onRetry }: { categories: Category[]; loading: boolean; error: string; onRetry: () => void }) {
  return (
    <section className="container-x py-20" id="categories">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">What we collect</span>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            Every kind of waste, <span className="italic text-moss">one platform</span>.
          </h2>
        </div>
        <Link href="/waste-categories" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-moss hover:text-forest">
          View all categories <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>

      {error ? (
        <div className="mt-10 rounded-3xl border border-dashed border-line bg-white/60 p-10 text-center">
          <p className="text-sm text-muted">{error}</p>
          <button onClick={onRetry} className={buttonClasses("outline", "sm", "mt-4")}>Try again</button>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-line bg-white">
                  <Skeleton className="h-44 w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-2/3" />
                  </div>
                </div>
              ))
            : categories.slice(0, 6).map((category) => (
                <Link
                  key={category._id}
                  href="/waste-categories"
                  className="group relative overflow-hidden rounded-3xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-moss/30 hover:shadow-[0_24px_50px_-30px_rgba(15,61,46,0.45)]"
                >
                  <div className="relative h-44 overflow-hidden bg-sand">
                    <CategoryImage category={category} />
                    <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-forest shadow-sm backdrop-blur">
                      {BDT(category.pricePerKg)} / kg
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-ink">{category.name}</h3>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-soft text-forest transition group-hover:bg-forest group-hover:text-lime">
                        <ArrowRight className="h-3.5 w-3.5 -rotate-45 transition group-hover:rotate-0" />
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{category.description}</p>
                    <span className="mt-3 inline-block text-xs font-semibold text-moss underline-offset-4 group-hover:underline">Learn more</span>
                  </div>
                </Link>
              ))}
        </div>
      )}
    </section>
  );
}

function CategoryImage({ category }: { category: Category }) {
  const [failed, setFailed] = useState(false);
  if (failed || !category.image) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-lime-soft to-sand text-6xl">
        {categoryEmoji(category.name)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolveImage(category.image)}
      alt={category.name}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
    />
  );
}

const WHY = [
  { icon: ShieldCheck, title: "Verified recycling", text: "Every collected kilogram is sorted, weighed and processed by vetted operators and centers." },
  { icon: Coins, title: "Transparent pricing", text: "Pay per kilogram with admin-defined rates. The final fee comes from the actual weight - never a guess." },
  { icon: Truck, title: "Doorstep pickup", text: "Book a slot that suits you. Our operators collect from your home or office on schedule." },
  { icon: Clock3, title: "Track every step", text: "From requested to completed - follow each status change on a simple timeline." },
  { icon: Wallet, title: "Secure payments", text: "Server-verified payments with duplicate protection. Retry a failed payment any time." },
  { icon: Leaf, title: "Real impact reports", text: "See your recyclable vs non-recyclable totals and where your waste actually went." },
];

function WhyChooseUs() {
  return (
    <section className="relative overflow-hidden bg-forest py-20 text-cream">
      <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-lime/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-10 h-64 w-64 rounded-full bg-leaf/20 blur-3xl" />
      <div className="container-x relative">
        <div className="max-w-2xl">
          <span className="eyebrow !text-lime before:!bg-lime">Why choose us</span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">
            Waste management that feels <span className="italic text-lime">effortless</span>.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream/60">
            Built for households, businesses and the operators who keep the city clean - with every role getting exactly the tools they need.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((item) => (
            <div key={item.title} className="group rounded-3xl border border-cream/10 bg-cream/[0.04] p-6 transition hover:border-lime/40 hover:bg-cream/[0.07]">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime/15 text-lime transition group-hover:bg-lime group-hover:text-forest">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-cream/55">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: Recycle, title: "Submit a request", text: "Pick categories, estimate the weight and choose a pickup slot." },
  { icon: BadgeCheck, title: "Admin approves", text: "We review the request and assign the nearest available operator." },
  { icon: Truck, title: "Operator collects", text: "Waste is picked up on schedule and weighed on site." },
  { icon: Wallet, title: "Pay the final fee", text: "The system calculates the exact fee from actual weight. Pay securely." },
  { icon: Leaf, title: "Sorted & recycled", text: "Materials are processed and you receive the recycling summary." },
];

function HowItWorks() {
  return (
    <section className="container-x py-20">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow justify-center">How it works</span>
        <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
          Five steps from bin to <span className="italic text-moss">rebirth</span>.
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          A simple, tracked workflow shared by customers, operators and admins - so nothing gets lost along the way.
        </p>
      </div>

      <div className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
        <div className="absolute left-0 right-0 top-7 hidden border-t-2 border-dashed border-moss/20 lg:block" aria-hidden />
        {STEPS.map((step, i) => (
          <div key={step.title} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
            <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-cream bg-forest text-lime shadow-[0_10px_25px_-12px_rgba(15,61,46,0.6)]">
              <step.icon className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-lime text-[10px] font-bold text-forest">
                {i + 1}
              </span>
            </div>
            <div className="pb-2 lg:pb-0">
              <h3 className="font-display text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Awareness() {
  return (
    <section className="container-x py-10">
      <div className="grid items-center gap-12 rounded-[2.5rem] border border-line bg-white/60 p-6 sm:p-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative order-2 lg:order-1">
          <div className="absolute -left-3 -top-3 h-24 w-24 rounded-3xl bg-lime/40" aria-hidden />
          <div className="relative overflow-hidden rounded-[2rem] border border-forest/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={AWARENESS_IMAGE}
              alt="Illustration of a circular recycling economy"
              width={800}
              height={600}
              className="h-auto w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-4 right-4 flex items-center gap-2 rounded-2xl bg-forest px-4 py-3 text-cream shadow-xl">
            <Leaf className="h-4 w-4 text-lime" />
            <span className="text-xs font-semibold">Circular by design</span>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <span className="eyebrow">Recycling awareness</span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            Less landfill. <span className="italic text-moss">More life.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            A clean city is not about hiding waste - it is about separating it well. When plastic, paper,
            glass and metal stay clean and sorted, they become raw material again instead of polluting
            rivers and soil for generations.
          </p>

          <ul className="mt-7 space-y-4">
            {[
              { title: "Separate at the source", text: "Rinse and sort before pickup - it dramatically increases what can actually be recycled." },
              { title: "Compost what lives", text: "Organic waste becomes compost and biogas when kept out of the general bin." },
              { title: "Close the loop", text: "Every kg of recyclable material saves energy, water and virgin resources." },
            ].map((item) => (
              <li key={item.title} className="flex gap-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime-soft text-forest">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <Link href="/about" className={buttonClasses("outline", "md", "mt-8")}>
            Learn about our mission <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  {
    quote: "I used to wait for the informal collector who took everything mixed together. Now I book a slot, the operator weighs my waste, and I can actually see what was recycled.",
    name: "Ayesha Khan",
    role: "Homeowner · Dhanmondi",
  },
  {
    quote: "Our office generates a lot of paper and e-waste. The monthly summary makes our sustainability report trivial - and the admin dashboard keeps everything organised.",
    name: "Tanvir Islam",
    role: "Office manager · Gulshan",
  },
  {
    quote: "The recycling step is my favourite part. After payment, I get a breakdown of recyclable vs non-recyclable for each category. It feels honest, not just a green badge.",
    name: "Nusrat Jahan",
    role: "Customer · Mirpur",
  },
];

function Testimonials() {
  return (
    <section className="container-x py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Community</span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            People who <span className="italic text-moss">give a damn</span>.
          </h2>
        </div>
        <div className="flex items-center gap-1.5 text-amber-500">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-current" />
          ))}
          <span className="ml-1 text-xs font-semibold text-muted">4.9 average rating</span>
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <figure key={t.name} className="flex flex-col rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(15,61,46,0.4)]">
            <Quote className="h-7 w-7 rotate-180 text-lime" />
            <blockquote className="mt-4 flex-1 text-[13.5px] leading-relaxed text-ink/80">{t.quote}</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest font-display text-sm font-bold text-lime">
                {t.name.split(" ").map((p) => p[0]).join("")}
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{t.name}</p>
                <p className="text-[11px] text-muted">{t.role}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const FAQS = [
  { q: "How is the collection fee calculated?", a: "Each waste category has an admin-defined price per kilogram. Your request shows an estimate based on the weight you enter, and the final fee is calculated by the system from the actual weight the operator records after collection." },
  { q: "Which areas do you serve?", a: "We operate in the service areas managed by our admin team, and more are added over time. The pickup form only lists areas that are active right now, so you always see the current coverage when you request a pickup." },
  { q: "What happens after I submit a request?", a: "The admin reviews it, approves it and assigns an operator. The operator confirms a pickup schedule, collects and weighs your waste, and then you pay the final fee online. After payment, the operator records the recycling details and completes the request." },
  { q: "Can I cancel a request?", a: "Yes - while it is Requested, Approved or Scheduled. Once the operator starts collection you can no longer cancel it yourself, but you can contact support through the admin." },
  { q: "How do I know my waste was actually recycled?", a: "After processing, each category gets a recycling record with recyclable and non-recyclable weights plus the recycling center. You can see the full summary on the request details page in your dashboard." },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="container-x py-10">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <span className="eyebrow">Questions</span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            Everything you might <span className="italic text-moss">wonder</span>.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Still curious? Chat with EcoBot in the corner - it knows the platform inside out.
          </p>
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-white/70 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-soft text-forest"><MapPin className="h-4 w-4" /></span>
            <div className="text-xs">
              <p className="font-bold text-ink">Serving Dhaka &amp; growing</p>
              <p className="text-muted">Check active areas during request checkout.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={faq.q} className={cn("overflow-hidden rounded-2xl border transition-all", open === i ? "border-moss/30 bg-white shadow-sm" : "border-line bg-white/50")}>
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                <span className="text-sm font-semibold text-ink">{faq.q}</span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-moss transition-transform", open === i && "rotate-180")} />
              </button>
              {open === i && <p className="px-5 pb-5 text-[13px] leading-relaxed text-muted">{faq.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBand({ dashboardHref }: { dashboardHref: string | null }) {
  return (
    <section className="container-x pb-6 pt-14">
      <div className="grain relative overflow-hidden rounded-[2.5rem] bg-forest px-6 py-14 text-center text-cream sm:px-12">
        <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-lime/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-leaf/25 blur-3xl" />
        <Leaf className="mx-auto h-8 w-8 text-lime" />
        <h2 className="relative mx-auto mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-[2.6rem]">
          Ready to make your waste <span className="italic text-lime">count</span>?
        </h2>
        <p className="relative mx-auto mt-3 max-w-xl text-sm text-cream/60">
          Join EcoCollect today - book your first pickup and see exactly where your waste goes.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          {dashboardHref ? (
            <Link href={dashboardHref} className={buttonClasses("secondary", "lg")}>Go to Dashboard <ArrowRight className="h-4 w-4" /></Link>
          ) : (
            <>
              <Link href="/register" className={buttonClasses("secondary", "lg")}>Create an account <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/login" className={buttonClasses("outline", "lg", "border-cream/25 text-cream hover:border-cream hover:bg-cream/10")}>Login</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Page ----------------------------------- */

export default function HomePage() {
  const { user, dashboardPath } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      api<{ items: Category[] }>("/api/categories?active=true"),
      api<PublicStats>("/api/stats/public").catch(() => null),
    ])
      .then(([catData, statData]) => {
        if (cancelled) return;
        setCategories(catData.items);
        setStats(statData);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load waste categories. Is the API running?");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const pickupHref = user ? (user.role === "CUSTOMER" ? "/dashboard/request-pickup" : dashboardPath) : "/register";

  return (
    <>
      <Hero pickupHref={pickupHref} stats={stats} />
      <CategoriesSection categories={categories} loading={loading} error={error} onRetry={() => setRetryKey((k) => k + 1)} />
      <WhyChooseUs />
      <HowItWorks />
      <Awareness />
      <Testimonials />
      <Faq />
      <CtaBand dashboardHref={user ? dashboardPath : null} />
    </>
  );
}
