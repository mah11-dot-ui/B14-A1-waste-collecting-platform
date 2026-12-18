"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, PackageOpen, Search } from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Category } from "@/lib/types";
import { BDT, categoryEmoji } from "@/lib/utils";
import { buttonClasses, EmptyState, Input, Modal, Skeleton } from "@/components/ui";

export default function WasteCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Category | null>(null);

  const pickupHref = !user ? "/login" : user.role === "CUSTOMER" ? "/dashboard/request-pickup" : user.role === "ADMIN" ? "/admin/requests" : "/operator/requests";

  useEffect(() => {
    api<{ items: Category[] }>("/api/categories?active=true")
      .then((data) => setCategories(data.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load categories."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (c) => c.name.toLowerCase().includes(term) || c.description.toLowerCase().includes(term) || c.examples?.some((e) => e.toLowerCase().includes(term))
    );
  }, [categories, search]);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-leaf/10 blur-3xl" />
        <div className="container-x relative py-16 lg:py-20">
          <span className="eyebrow">Waste categories</span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.08] text-ink sm:text-5xl">
            Know your waste. <span className="italic text-moss">Sort it right.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Every category we collect, with live pricing and examples of accepted items - managed
            directly by the EcoCollect admin team.
          </p>

          <div className="relative mt-8 max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plastic, glass, e-waste, price..."
              className="h-12 rounded-full pl-11"
              aria-label="Search waste categories"
            />
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        {error ? (
          <EmptyState
            icon={<PackageOpen className="h-5 w-5" />}
            title="Categories are unavailable"
            description={`${error} Make sure the EcoCollect API is running, then refresh.`}
          />
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-3xl border border-line bg-white">
                <Skeleton className="h-48 w-full rounded-none" />
                <div className="space-y-3 p-6">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-9 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title={categories.length ? "No categories match your search" : "No active categories yet"}
            description={categories.length ? "Try a different keyword or clear the search." : "The admin hasn't published any active waste categories yet. Check back soon."}
            action={categories.length ? <button onClick={() => setSearch("")} className={buttonClasses("outline", "sm")}>Clear search</button> : undefined}
          />
        ) : (
          <>
            <p className="mb-6 text-xs font-medium uppercase tracking-wide text-muted">
              {filtered.length} active {filtered.length === 1 ? "category" : "categories"}
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((category) => (
                <article key={category._id} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition hover:-translate-y-1 hover:border-moss/30 hover:shadow-[0_24px_50px_-30px_rgba(15,61,46,0.4)]">
                  <div className="relative h-48 overflow-hidden bg-sand">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveImage(category.image)} alt={category.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-lime-soft to-sand text-6xl">{categoryEmoji(category.name)}</div>
                    )}
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-forest shadow-sm">
                      {BDT(category.pricePerKg)} / kg
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="font-display text-xl font-bold text-ink">{category.name}</h2>
                    <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{category.description}</p>
                    {category.examples?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {category.examples.slice(0, 3).map((example) => (
                          <span key={example} className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-medium text-ink/70">{example}</span>
                        ))}
                        {category.examples.length > 3 && <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-medium text-ink/70">+{category.examples.length - 3}</span>}
                      </div>
                    )}
                    <div className="mt-auto flex gap-2 pt-5">
                      <button onClick={() => setSelected(category)} className={buttonClasses("outline", "sm", "flex-1")}>Details</button>
                      <Link href={pickupHref} className={buttonClasses("primary", "sm", "flex-1")}>
                        Request pickup
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Details modal */}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name} description="Accepted waste and collection details"
        footer={
          <>
            <button onClick={() => setSelected(null)} className={buttonClasses("ghost", "sm")}>Close</button>
            <Link href={pickupHref} className={buttonClasses("primary", "sm")}>Request Pickup <ArrowRight className="h-4 w-4" /></Link>
          </>
        }
      >
        {selected && (
          <div>
            <div className="overflow-hidden rounded-2xl bg-sand">
              {selected.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveImage(selected.image)} alt={selected.name} className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-52 items-center justify-center text-6xl">{categoryEmoji(selected.name)}</div>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Collection price</p>
              <p className="rounded-full bg-lime-soft px-3 py-1 font-display text-base font-bold text-forest">{BDT(selected.pricePerKg)} / kg</p>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">{selected.description}</p>
            {selected.examples?.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wide text-moss">Examples of accepted waste</p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {selected.examples.map((example) => (
                    <li key={example} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[13px] text-ink/80 ring-1 ring-line">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-moss" /> {example}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-5 rounded-xl bg-white px-3.5 py-2.5 text-[12px] leading-relaxed text-muted ring-1 ring-line">
              The estimated fee is shown before you submit a request. The final fee is calculated from the actual weight recorded by the operator after pickup.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
