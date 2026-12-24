"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, ClipboardList, Eye, MapPin, Search } from "lucide-react";
import { api } from "@/lib/api";
import type { CollectionRequest, Paginated, RequestStatus } from "@/lib/types";
import { BDT, cn, formatDate, kg, pageWindow, STATUS_LABELS } from "@/lib/utils";
import { Alert, EmptyState, Input, PaymentBadge, Select, Skeleton, StatusBadge } from "@/components/ui";

const STATUSES = Object.keys(STATUS_LABELS) as RequestStatus[];

export default function OperatorRequestsPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<CollectionRequest> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "8", sort });
    if (debounced) params.set("search", debounced);
    if (status) params.set("status", status);
    api<Paginated<CollectionRequest>>(`/api/requests?${params.toString()}`, { auth: true })
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load assigned requests."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, status, sort, page]);

  return (
    <div>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Operator workspace</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">My assigned requests</h1>
        <p className="mt-1.5 text-[13px] text-muted">Only requests assigned to you are shown here.</p>
      </div>

      <div className="rounded-3xl border border-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search request number or customer name..." className="h-10 pl-10" />
          </div>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-10 text-xs sm:w-48" aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </Select>
          <button
            onClick={() => { setSort((s) => (s === "desc" ? "asc" : "desc")); setPage(1); }}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11px] font-semibold text-ink/70 transition hover:border-moss/40 hover:text-moss"
            title="Toggle sort order by request date"
          >
            <ArrowUpDown className="h-3.5 w-3.5" /> {sort === "desc" ? "Newest" : "Oldest"}
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <Alert variant="error">{error}</Alert>
          ) : loading ? (
            <div className="space-y-2.5">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No assigned requests"
              description={debounced || status ? "Try a different search or filter." : "The admin will assign requests to you after approval."}
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[46rem] text-left text-[12.5px]">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-muted">
                      <th className="px-3 py-2.5 font-bold">Request</th>
                      <th className="px-3 py-2.5 font-bold">Customer</th>
                      <th className="px-3 py-2.5 font-bold">Pickup</th>
                      <th className="px-3 py-2.5 font-bold">Schedule</th>
                      <th className="px-3 py-2.5 text-right font-bold">Weight</th>
                      <th className="px-3 py-2.5 text-right font-bold">Fee</th>
                      <th className="px-3 py-2.5 font-bold">Status</th>
                      <th className="px-3 py-2.5 text-right font-bold">Open</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((request) => (
                      <tr key={request._id} className="transition hover:bg-cream/50">
                        <td className="px-3 py-3">
                          <p className="font-bold text-ink">{request.requestNumber}</p>
                          <p className="text-[10.5px] text-muted">{formatDate(request.createdAt)}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-ink">{request.customer?.name}</p>
                          <p className="text-[10.5px] text-muted">{request.customer?.phone}</p>
                        </td>
                        <td className="max-w-44 px-3 py-3">
                          <p className="flex items-center gap-1 truncate text-[11.5px] text-ink/80"><MapPin className="h-3 w-3 shrink-0 text-moss" /> {request.pickupAddress}</p>
                          <p className="text-[10.5px] text-muted">{request.area?.name}</p>
                        </td>
                        <td className="px-3 py-3 text-[11.5px]">
                          {request.scheduledDate ? <span className="font-medium text-emerald-700">{formatDate(request.scheduledDate)} · {request.scheduledTimeSlot}</span> : <span className="text-muted">Preferred {formatDate(request.preferredDate)}</span>}
                        </td>
                        <td className="px-3 py-3 text-right">{kg(request.actualTotalWeight || request.estimatedTotalWeight)}</td>
                        <td className="px-3 py-3 text-right font-semibold">{BDT(request.finalFee ?? request.estimatedFee)}</td>
                        <td className="px-3 py-3">
                          <div className="flex flex-col items-start gap-1"><StatusBadge status={request.status} /><PaymentBadge status={request.paymentStatus} /></div>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Link href={`/operator/requests/${request._id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-moss transition hover:border-moss hover:bg-lime-soft" aria-label="Open request">
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {data.items.map((request) => (
                  <Link key={request._id} href={`/operator/requests/${request._id}`} className="block rounded-2xl border border-line p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-ink">{request.requestNumber}</p>
                        <p className="truncate text-[10.5px] text-muted">{request.customer?.name} · {formatDate(request.createdAt)}</p>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-muted"><MapPin className="h-3 w-3 text-moss" /> {request.pickupAddress}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className="min-w-0 break-words text-muted">{kg(request.actualTotalWeight || request.estimatedTotalWeight)}</span>
                      <span className="min-w-0 break-words text-right font-bold">{BDT(request.finalFee ?? request.estimatedFee)}</span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[11px] text-muted">
                <p>Showing {data.items.length} of {data.total} · page {data.page} of {data.pages}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={data.page <= 1} className="flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 font-semibold disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> Prev</button>
                  {pageWindow(data.page, data.pages).map((n) => (
                    <button key={n} onClick={() => setPage(n)} className={cn("h-8 w-8 rounded-full border text-[11px] font-bold", data.page === n ? "border-forest bg-forest text-cream" : "border-line bg-white")}>{n}</button>
                  ))}
                  <button onClick={() => setPage((p) => Math.min(p + 1, data.pages))} disabled={data.page >= data.pages} className="flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 font-semibold disabled:opacity-40">Next <ChevronRight className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
