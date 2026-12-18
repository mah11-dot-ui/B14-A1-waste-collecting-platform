"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, CalendarClock, CircuitBoard, ClipboardList, Home, Leaf, Recycle, Truck } from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Category } from "@/lib/types";
import { BDT, categoryEmoji } from "@/lib/utils";
import { buttonClasses, Skeleton } from "@/components/ui";

const services = [
  { icon: Home, title: "Household pickup", text: "Scheduled doorstep collection for homes, apartments and housing societies - sorted, weighed and documented." },
  { icon: Building2, title: "Business & office", text: "Recurring collection programs for offices, restaurants and retail, with recycling summaries you can report on." },
  { icon: CircuitBoard, title: "E-waste handling", text: "Phones, laptops, cables and batteries routed to certified processing - never to a landfill." },
  { icon: ClipboardList, title: "Recycling reports", text: "Per-request records of recyclable vs non-recyclable weight, centers used and processing status." },
];

const steps = [
  { icon: CalendarClock, title: "Book a slot", text: "Choose a date and time window." },
  { icon: Truck, title: "We collect", text: "An assigned operator picks up and weighs." },
  { icon: Recycle, title: "We process", text: "Sorted and recycled at partner centers." },
  { icon: Leaf, title: "You see impact", text: "Full recycling summary in your dashboard." },
];

export default function ServicesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pickupHref = !user ? "/login" : user.role === "CUSTOMER" ? "/dashboard/request-pickup" : user.role === "ADMIN" ? "/admin/requests" : "/operator/requests";

  useEffect(() => {
    api<{ items: Category[] }>("/api/categories?active=true")
      .then((data) => setCategories(data.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load waste streams."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Header */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime/30 blur-3xl" />
        <div className="container-x relative py-16 lg:py-20">
          <span className="eyebrow">Our services</span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.08] text-ink sm:text-5xl">
            Collection that fits <span className="italic text-moss">your life</span>.
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Whether you have a single bag of bottles or an office full of paper and e-waste, we pick it
            up, weigh it and make sure it ends up in the right stream.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={pickupHref} className={buttonClasses("primary", "md")}>Request Pickup <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/waste-categories" className={buttonClasses("outline", "md")}>Browse categories</Link>
          </div>
        </div>
      </section>

      {/* Core services */}
      <section className="container-x py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <div key={s.title} className="group rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:border-moss/30 hover:shadow-[0_24px_50px_-30px_rgba(15,61,46,0.35)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-soft text-forest transition group-hover:bg-forest group-hover:text-lime">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Waste streams */}
      <section className="container-x pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Waste streams</span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">What we accept today.</h2>
            <p className="mt-3 max-w-xl text-sm text-muted">Live from the admin dashboard - categories and prices update automatically.</p>
          </div>
          <Link href="/waste-categories" className="text-sm font-semibold text-moss hover:text-forest">Full category guide →</Link>
        </div>

        {error && <p className="mt-8 rounded-2xl border border-dashed border-line bg-white/60 p-6 text-sm text-muted">{error} Is the API running?</p>}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-3xl" />)
            : categories.map((category) => (
                <div key={category._id} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 transition hover:border-moss/30 hover:shadow-sm">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveImage(category.image)} alt={category.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-3xl">{categoryEmoji(category.name)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate font-display text-base font-bold text-ink">{category.name}</h3>
                      <span className="shrink-0 rounded-full bg-lime-soft px-2.5 py-0.5 text-[11px] font-bold text-forest">{BDT(category.pricePerKg)}/kg</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{category.description}</p>
                    <Link href={pickupHref} className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-moss hover:text-forest">
                      Request pickup <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* Process strip */}
      <section className="border-y border-line bg-white/50 py-14">
        <div className="container-x grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime"><s.icon className="h-5 w-5" /></span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">Step {i + 1}</p>
                <h3 className="mt-0.5 font-display text-base font-bold text-ink">{s.title}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x py-16 text-center">
        <h2 className="mx-auto max-w-xl font-display text-3xl font-bold text-ink">Not sure which category your waste belongs to?</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted">Ask EcoBot - the recycling assistant in the corner - or check the category guide with accepted examples.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/waste-categories" className={buttonClasses("primary", "md")}>Category guide</Link>
          <Link href="/about" className={buttonClasses("outline", "md")}>About us</Link>
        </div>
      </section>
    </div>
  );
}
