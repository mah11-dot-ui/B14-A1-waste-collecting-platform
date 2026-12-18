"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Banknote, CalendarClock, CheckCircle2, Leaf, Package, PlusCircle, Scale, Timer } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { CustomerStats } from "@/lib/types";
import { BDT, formatDate, kg } from "@/lib/utils";
import { Alert, StatusBadge, Skeleton } from "@/components/ui";
import { PageIntro, Panel, StatCard, StatusDonut } from "@/components/dashboard/widgets";

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);

  useEffect(() => {
    api<CustomerStats>("/api/stats/customer", { auth: true })
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load your dashboard."));
  }, []);

  return (
    <div>
      <PageIntro
        eyebrow="Customer dashboard"
        title={`${greeting}, ${user?.name?.split(" ")[0] || "there"} 👋`}
        description="Here is what is happening with your waste collection."
        action={
          <Link href="/dashboard/request-pickup" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-cream transition hover:bg-moss">
            <PlusCircle className="h-4 w-4" /> New pickup request
          </Link>
        }
      />

      {error && <Alert variant="error" className="mb-5">{error}</Alert>}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {!stats ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[7.5rem] rounded-3xl" />)
        ) : (
          <>
            <StatCard icon={Package} label="Total requests" value={stats.summary.totalRequests} hint="All time" />
            <StatCard icon={Timer} label="Pending" value={stats.summary.pending} hint="Requested or approved" tone="amber" />
            <StatCard icon={CalendarClock} label="Scheduled" value={stats.summary.scheduled} hint="Pickups confirmed" tone="sky" />
            <StatCard icon={CheckCircle2} label="Completed" value={stats.summary.completed} hint="Fully recycled" tone="lime" />
            <StatCard icon={Scale} label="Waste collected" value={kg(stats.summary.totalWaste)} hint="Actual weighed" tone="moss" />
            <StatCard icon={Banknote} label="Total paid" value={BDT(stats.summary.totalPaid)} hint={`${stats.summary.paidCount} payments`} tone="clay" />
          </>
        )}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        {/* Recent requests */}
        <Panel
          title="Recent requests"
          description="Your latest collection activity"
          action={<Link href="/dashboard/requests" className="inline-flex items-center gap-1 text-xs font-bold text-moss hover:text-forest">View all <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {!stats ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : stats.recent.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line py-10 text-center">
              <Leaf className="h-6 w-6 text-moss" />
              <p className="text-sm font-semibold text-ink">No requests yet</p>
              <p className="text-xs text-muted">Book your first pickup and start recycling.</p>
              <Link href="/dashboard/request-pickup" className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-moss">Request pickup <ArrowRight className="h-3 w-3" /></Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recent.map((request) => (
                <li key={request._id}>
                  <Link href={`/dashboard/requests/${request._id}`} className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-ink group-hover:text-moss">{request.requestNumber}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {request.categories?.map((c) => c.name).join(", ")} · {formatDate(request.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="text-[12px] font-bold text-ink">{request.finalFee != null ? BDT(request.finalFee) : BDT(request.estimatedFee)}</p>
                        <p className="text-[10px] text-muted">{request.finalFee != null ? "final" : "estimated"}</p>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Status overview */}
        <Panel title="Request status overview" description="Distribution of your requests">
          {!stats ? <Skeleton className="h-[220px]" /> : <StatusDonut data={stats.statusDistribution} />}
        </Panel>
      </div>

      {/* Quick actions */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          { href: "/dashboard/request-pickup", icon: PlusCircle, title: "Request a pickup", text: "Multi-category collection with live pricing." },
          { href: "/dashboard/payments", icon: Banknote, title: "Payment history", text: "Every transaction, receipt and status." },
          { href: "/dashboard/profile", icon: ArrowUpRight, title: "Your profile", text: "Keep contact details and address updated." },
        ].map((action) => (
          <Link key={action.href} href={action.href} className="group flex items-start gap-3.5 rounded-3xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-moss/30 hover:shadow-sm">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lime-soft text-forest transition group-hover:bg-forest group-hover:text-lime">
              <action.icon className="h-4.5 w-4.5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">{action.title}</span>
              <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{action.text}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
