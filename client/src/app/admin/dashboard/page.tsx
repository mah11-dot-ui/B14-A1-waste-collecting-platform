"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Banknote, CalendarClock, CheckCircle2, ClipboardList, Leaf, MapPin, Package, Scale, Timer, Users } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { AdminStats } from "@/lib/types";
import { BDT, kg } from "@/lib/utils";
import { Alert, Skeleton } from "@/components/ui";
import { CategoryBars, MonthlyBars, PageIntro, Panel, RecycledDonut, RevenueArea, StatCard, StatusDonut } from "@/components/dashboard/widgets";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<AdminStats>("/api/stats/admin", { auth: true })
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load platform analytics."));
  }, []);

  const s = stats?.summary;

  return (
    <div>
      <PageIntro
        eyebrow="Admin workspace"
        title={`Platform overview`}
        description={`Welcome back, ${user?.name?.split(" ")[0] || "admin"}. Everything happening across EcoCollect.`}
        action={
          <Link href="/admin/requests" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-cream transition hover:bg-moss">
            <ClipboardList className="h-4 w-4" /> Manage requests
          </Link>
        }
      />

      {error && <Alert variant="error" className="mb-5">{error}</Alert>}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-3">
        {!stats ? (
          Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-[7.5rem] rounded-3xl" />)
        ) : (
          <>
            <StatCard icon={Users} label="Total customers" value={s!.totalCustomers} hint="Registered accounts" />
            <StatCard icon={Users} label="Total operators" value={s!.totalOperators} hint="Collection staff" tone="moss" />
            <StatCard icon={ClipboardList} label="Collection requests" value={s!.totalRequests} hint="All time" tone="lime" />
            <StatCard icon={Timer} label="Pending requests" value={s!.pendingRequests} hint="Waiting for approval" tone="amber" />
            <StatCard icon={CalendarClock} label="Scheduled pickups" value={s!.scheduledPickups} hint="Confirmed by operators" tone="sky" />
            <StatCard icon={CheckCircle2} label="Completed requests" value={s!.completedRequests} hint="Fully recycled" tone="lime" />
            <StatCard icon={Scale} label="Waste collected" value={kg(s!.totalWaste)} hint="Actual weighed" />
            <StatCard icon={Leaf} label="Total recycled" value={kg(s!.totalRecycled)} hint={`${kg(s!.totalNonRecyclable)} non-recyclable`} tone="moss" />
            <StatCard icon={Banknote} label="Total revenue" value={BDT(s!.totalRevenue)} hint={`${s!.totalPayments} verified payments`} tone="clay" />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Monthly collection requests" description="Requests created over the last 12 months">
          {!stats ? <Skeleton className="h-[250px]" /> : <MonthlyBars data={stats.monthlyRequests.map((m) => ({ month: m.month, value: m.requests }))} />}
        </Panel>
        <Panel title="Monthly revenue" description="Verified payments per month">
          {!stats ? <Skeleton className="h-[250px]" /> : <RevenueArea data={stats.monthlyRevenue} />}
        </Panel>
        <Panel title="Waste category distribution" description="Weight handled per category (actual where collected)">
          {!stats ? <Skeleton className="h-[240px]" /> : <CategoryBars data={stats.categoryDistribution} />}
        </Panel>
        <div className="grid gap-5 sm:grid-cols-2 xl:col-span-1">
          <Panel title="Recycled vs non-recycled" description="Processing outcome">
            {!stats ? <Skeleton className="h-[220px]" /> : <RecycledDonut recycled={stats.recycledVsNonRecycled.recycled} nonRecycled={stats.recycledVsNonRecycled.nonRecycled} />}
          </Panel>
          <Panel title="Request status mix" description="Current pipeline">
            {!stats ? <Skeleton className="h-[220px]" /> : <StatusDonut data={stats.statusDistribution} />}
          </Panel>
        </div>
      </div>

      {/* Area + center performance */}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Area-wise collection" description="Requests and collected weight per service area" action={<Link href="/admin/areas" className="text-xs font-bold text-moss hover:text-forest">Manage areas <ArrowUpRight className="inline h-3 w-3" /></Link>}>
          {!stats ? (
            <Skeleton className="h-40" />
          ) : stats.areaStats.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">No area activity yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.areaStats.map((area) => {
                const max = Math.max(...stats.areaStats.map((a) => a.requests), 1);
                return (
                  <li key={`${area.area}-${area.city}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-moss" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2 text-[11.5px]">
                        <span className="min-w-0 truncate font-semibold text-ink">{area.area} <span className="font-normal text-muted">· {area.city}</span></span>
                        <span className="min-w-0 break-words text-right text-muted">{area.requests} req · {kg(area.weight)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream">
                        <div className="h-full rounded-full bg-lime" style={{ width: `${(area.requests / max) * 100}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Recycling center performance" description="Recyclable weight processed per center">
          {!stats ? (
            <Skeleton className="h-40" />
          ) : stats.centerPerformance.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">No recycling records yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {stats.centerPerformance.map((center, i) => (
                <div key={center.center} className="rounded-2xl border border-line bg-cream/50 p-4">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${i === 0 ? "bg-forest text-lime" : "bg-lime-soft text-forest"}`}><Package className="h-4 w-4" /></span>
                  <p className="mt-2.5 truncate text-[11.5px] font-bold text-ink">{center.center}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">{center.records} records</p>
                  <p className="mt-1 break-words font-display text-sm font-bold text-moss">{kg(center.recyclable)}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
