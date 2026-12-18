"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, ClipboardList, Inbox, Scale, Timer, Truck, Wallet } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { OperatorStats } from "@/lib/types";
import { BDT, formatDate, kg } from "@/lib/utils";
import { Alert, Skeleton, StatusBadge } from "@/components/ui";
import { CategoryBars, MonthlyBars, PageIntro, Panel, StatCard, StatusDonut } from "@/components/dashboard/widgets";

export default function OperatorDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<OperatorStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<OperatorStats>("/api/stats/operator", { auth: true })
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load your overview."));
  }, []);

  return (
    <div>
      <PageIntro
        eyebrow="Operator workspace"
        title={`Welcome back, ${user?.name?.split(" ")[0] || "operator"}`}
        description="Your assigned pickups, collections and recycling at a glance."
        action={<Link href="/operator/requests" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-cream transition hover:bg-moss"><ClipboardList className="h-4 w-4" /> Open request queue</Link>}
      />

      {error && <Alert variant="error" className="mb-5">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {!stats ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[7.5rem] rounded-3xl" />)
        ) : (
          <>
            <StatCard icon={ClipboardList} label="Assigned" value={stats.summary.totalAssigned} hint="All requests" />
            <StatCard icon={Inbox} label="New assigned" value={stats.summary.newAssigned} hint="Need scheduling" tone="amber" />
            <StatCard icon={Truck} label="Scheduled" value={stats.summary.scheduled} hint="Ready for pickup" tone="sky" />
            <StatCard icon={Scale} label="Collected" value={stats.summary.collected} hint="Collected or paid" tone="moss" />
            <StatCard icon={CheckCircle2} label="Completed" value={stats.summary.completed} hint="Fully processed" tone="lime" />
            <StatCard icon={Wallet} label="Collected weight" value={kg(stats.summary.collectedWeight)} hint={`${BDT(stats.summary.revenue)} paid value`} tone="clay" />
          </>
        )}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Monthly collections" description="Collected waste weight (kg) per month">
          {!stats ? <Skeleton className="h-[250px]" /> : <MonthlyBars data={stats.monthlyCollections.map((m) => ({ month: m.month, value: m.weight }))} color="#2f8a63" valueLabel="Weight (kg)" />}
        </Panel>
        <Panel title="Waste category distribution" description="Across all your assigned requests">
          {!stats ? <Skeleton className="h-[240px]" /> : <CategoryBars data={stats.categoryDistribution} />}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Recent assignments"
          action={<Link href="/operator/requests" className="inline-flex items-center gap-1 text-xs font-bold text-moss hover:text-forest">View all <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {!stats ? (
            <div className="space-y-2.5">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : stats.recent.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">No assigned requests yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recent.map((request) => (
                <li key={request._id}>
                  <Link href={`/operator/requests/${request._id}`} className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-ink group-hover:text-moss">{request.requestNumber}</p>
                      <p className="text-[11px] text-muted">{request.customer?.name} · {formatDate(request.createdAt)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[10px] text-muted sm:block">{request.scheduledDate ? formatDate(request.scheduledDate) : "Not scheduled"}</span>
                      <StatusBadge status={request.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Request status mix" description="Where your work stands">
          {!stats ? <Skeleton className="h-[220px]" /> : <StatusDonut data={stats.statusDistribution} />}
        </Panel>
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-3xl border border-line bg-lime-soft/40 p-5 text-forest">
        <Timer className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="text-[12px] leading-relaxed text-forest/75">
          <p className="font-bold text-forest">Next best action</p>
          <p className="mt-0.5">
            {stats && stats.summary.newAssigned > 0
              ? `You have ${stats.summary.newAssigned} approved request(s) waiting for a pickup schedule.`
              : stats && stats.summary.scheduled > 0
              ? `You have ${stats.summary.scheduled} scheduled pickup(s) ready to be collected and weighed.`
              : "You are all caught up. New assignments will appear here automatically."}
          </p>
        </div>
      </div>
    </div>
  );
}
