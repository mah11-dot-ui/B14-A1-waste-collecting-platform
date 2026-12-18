"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Eye, ReceiptText, Search, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import type { CustomerStats, Paginated, Payment } from "@/lib/types";
import { BDT, cn, formatDate } from "@/lib/utils";
import { Alert, EmptyState, Input, Modal, PaymentBadge, Select, Skeleton } from "@/components/ui";

const STATUSES = ["PENDING", "PAID", "FAILED", "CANCELLED"];

export default function PaymentsPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Payment> | null>(null);
  const [summary, setSummary] = useState<CustomerStats["summary"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Payment | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api<CustomerStats>("/api/stats/customer", { auth: true }).then((s) => setSummary(s.summary)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "8" });
    if (debounced) params.set("search", debounced);
    if (status) params.set("status", status);
    api<Paginated<Payment>>(`/api/payments?${params.toString()}`, { auth: true })
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load payments."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, status, page]);

  return (
    <div>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Customer dashboard</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Payment history</h1>
        <p className="mt-1.5 text-[13px] text-muted">Every transaction linked to your collection requests.</p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-3xl border border-line bg-white p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Total paid</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">{summary ? BDT(summary.totalPaid) : "…"}</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-lime"><Wallet className="h-5 w-5" /></span>
        </div>
        <div className="flex items-center justify-between rounded-3xl border border-line bg-white p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Successful payments</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">{summary ? summary.paidCount : "…"}</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime text-forest"><ReceiptText className="h-5 w-5" /></span>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by transaction ID..." className="h-10 pl-10" />
          </div>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-10 text-xs sm:w-44" aria-label="Filter payment status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>

        <div className="p-4">
          {error ? (
            <Alert variant="error">{error}</Alert>
          ) : loading ? (
            <div className="space-y-2.5">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" />}
              title="No payments found"
              description={debounced || status ? "Try a different search or filter." : "Payments appear here once you pay for a collection."}
              action={<Link href="/dashboard/requests" className="mt-1 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-moss">View my requests</Link>}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-left text-[12.5px]">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-muted">
                      <th className="px-3 py-2.5 font-bold">Transaction</th>
                      <th className="px-3 py-2.5 font-bold">Request</th>
                      <th className="px-3 py-2.5 text-right font-bold">Amount</th>
                      <th className="px-3 py-2.5 font-bold">Method</th>
                      <th className="px-3 py-2.5 font-bold">Date</th>
                      <th className="px-3 py-2.5 font-bold">Status</th>
                      <th className="px-3 py-2.5 text-right font-bold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((payment) => {
                      const request = typeof payment.request === "object" ? payment.request : null;
                      return (
                        <tr key={payment.id} className="transition hover:bg-cream/50">
                          <td className="px-3 py-3 font-semibold text-ink">{payment.transactionId}</td>
                          <td className="px-3 py-3 text-muted">{request ? request.requestNumber : "—"}</td>
                          <td className="px-3 py-3 text-right font-bold">{BDT(payment.amount)}</td>
                          <td className="px-3 py-3">{payment.method}</td>
                          <td className="px-3 py-3 text-muted">{formatDate(payment.createdAt)}</td>
                          <td className="px-3 py-3"><PaymentBadge status={payment.status} /></td>
                          <td className="px-3 py-3 text-right">
                            <button onClick={() => setSelected(payment)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-moss transition hover:border-moss hover:bg-lime-soft" aria-label="View payment">
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[11px] text-muted">
                <p>Page {data.page} of {data.pages} · {data.total} transactions</p>
                <div className="flex gap-1.5">
                  <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={data.page <= 1} className="flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 font-semibold disabled:opacity-40">
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  {Array.from({ length: data.pages }).slice(0, 5).map((_, i) => (
                    <button key={i} onClick={() => setPage(i + 1)} className={cn("h-8 w-8 rounded-full border text-[11px] font-bold", data.page === i + 1 ? "border-forest bg-forest text-cream" : "border-line bg-white")}>{i + 1}</button>
                  ))}
                  <button onClick={() => setPage((p) => Math.min(p + 1, data.pages))} disabled={data.page >= data.pages} className="flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 font-semibold disabled:opacity-40">
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Payment details" description={selected?.transactionId}>
        {selected && (
          <div className="space-y-3 text-sm">
            {[
              ["Transaction ID", selected.transactionId],
              ["Amount", BDT(selected.amount)],
              ["Method", selected.method],
              ["Provider", selected.provider],
              ["Status", selected.status],
              ["Created", formatDate(selected.createdAt, true)],
              ["Verified", selected.verifiedAt ? formatDate(selected.verifiedAt, true) : "—"],
              ["Paid at", selected.paidAt ? formatDate(selected.paidAt, true) : "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 border-b border-line/70 pb-2.5 last:border-0">
                <span className="text-xs text-muted">{label}</span>
                <span className="text-right text-[13px] font-semibold text-ink">{value}</span>
              </div>
            ))}
            {typeof selected.request === "object" && (
              <Link href={`/dashboard/requests/${selected.request._id}`} onClick={() => setSelected(null)} className="inline-flex items-center gap-1 text-xs font-bold text-moss hover:text-forest">
                Open related request <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
