"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Leaf,
  MapPin,
  Phone,
  ReceiptText,
  StickyNote,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CollectionRequest, Payment, RecyclingRecord } from "@/lib/types";
import { BDT, cn, formatDate, kg } from "@/lib/utils";
import { Alert, Button, Modal, PaymentBadge, Skeleton, StatusBadge, Textarea } from "@/components/ui";
import { Panel } from "@/components/dashboard/widgets";
import { StatusTimeline } from "@/components/dashboard/timeline";

interface DetailResponse {
  request: CollectionRequest;
  payments: Payment[];
  recycling: RecyclingRecord[];
}

const CANCELABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await api<DetailResponse>(`/api/requests/${params.id}`, { auth: true });
      setData(result);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this request.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function payNow() {
    if (!data) return;
    setPaying(true);
    setActionError("");
    try {
      const result = await api<{ checkoutUrl: string }>(`/api/payments/checkout/${data.request._id}`, { method: "POST", auth: true });
      // External gateways (SSLCommerz) must leave the app; internal demo checkout uses the router.
      if (/^https?:\/\//i.test(result.checkoutUrl)) window.location.href = result.checkoutUrl;
      else router.push(result.checkoutUrl);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not start the payment.");
      setPaying(false);
    }
  }

  async function cancelRequest() {
    if (!data) return;
    setCancelling(true);
    try {
      await api(`/api/requests/${data.request._id}/cancel`, { method: "PATCH", auth: true, body: { reason: cancelReason } });
      setCancelOpen(false);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not cancel the request.");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-3xl" />
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-80 rounded-3xl" />
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="font-display text-xl font-bold text-ink">Request unavailable</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link href="/dashboard/requests" className="mt-5 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream">Back to my requests</Link>
      </div>
    );
  }

  const { request, payments, recycling } = data;
  const recyclable = recycling.reduce((s, r) => s + r.recyclableWeight, 0);
  const nonRecyclable = recycling.reduce((s, r) => s + r.nonRecyclableWeight, 0);
  const canPay = request.status === "AWAITING_PAYMENT";
  const canCancel = CANCELABLE.includes(request.status);

  return (
    <div>
      <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to my requests
      </Link>

      {/* Header */}
      <div className="mt-3 overflow-hidden rounded-3xl border border-line bg-white">
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">{request.requestNumber}</h1>
              <StatusBadge status={request.status} />
              <PaymentBadge status={request.paymentStatus} />
            </div>
            <p className="mt-1 text-xs text-muted">Requested on {formatDate(request.createdAt, true)} · {request.categories.length} categor{request.categories.length === 1 ? "y" : "ies"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canPay && <Button size="sm" onClick={payNow} loading={paying} className="h-9"><CreditCard className="h-3.5 w-3.5" /> Pay now</Button>}
            {canCancel && <Button size="sm" variant="outline" onClick={() => setCancelOpen(true)} className="h-9 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"><XCircle className="h-3.5 w-3.5" /> Cancel</Button>}
            <Link href="/dashboard/request-pickup" className="inline-flex h-9 items-center rounded-full bg-forest px-4 text-xs font-semibold text-cream hover:bg-moss">New request</Link>
          </div>
        </div>
        {actionError && <div className="px-5 pb-4 sm:px-6"><Alert variant="error">{actionError}</Alert></div>}
        {canPay && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-lime-soft/40 px-5 py-3 text-xs sm:px-6">
            <p className="font-semibold text-forest">Your final fee is ready: <span className="font-display text-base font-bold">{BDT(request.finalFee)}</span></p>
            <button onClick={payNow} className="font-bold text-moss underline underline-offset-4 hover:text-forest">Complete payment →</button>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="min-w-0 space-y-4">
          {/* Waste details */}
          <Panel title="Waste details" description="Estimated vs actually collected weight">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-[12.5px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-muted">
                    <th className="pb-2.5 font-bold">Category</th>
                    <th className="pb-2.5 text-right font-bold">Est. kg</th>
                    <th className="pb-2.5 text-right font-bold">Actual kg</th>
                    <th className="pb-2.5 text-right font-bold">৳/kg</th>
                    <th className="pb-2.5 text-right font-bold">Line total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {request.categories.map((item) => (
                    <tr key={item._id}>
                      <td className="py-2.5">
                        <p className="font-semibold text-ink">{item.name}</p>
                        {item.description && <p className="text-[10.5px] text-muted">{item.description}</p>}
                      </td>
                      <td className="py-2.5 text-right text-muted">{kg(item.estimatedWeight)}</td>
                      <td className="py-2.5 text-right font-semibold">{item.actualWeight != null ? kg(item.actualWeight) : "—"}</td>
                      <td className="py-2.5 text-right">{BDT(item.unitPrice)}</td>
                      <td className="py-2.5 text-right font-semibold">{BDT((item.actualWeight ?? item.estimatedWeight) * item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs sm:grid-cols-4">
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Est. weight</p><p className="mt-0.5 font-bold text-ink">{kg(request.estimatedTotalWeight)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Actual weight</p><p className="mt-0.5 font-bold text-ink">{request.actualTotalWeight ? kg(request.actualTotalWeight) : "—"}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Est. fee</p><p className="mt-0.5 font-bold text-ink">{BDT(request.estimatedFee)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Final fee</p><p className="mt-0.5 font-bold text-forest">{request.finalFee != null ? BDT(request.finalFee) : "Pending"}</p></div>
            </div>
          </Panel>

          {/* Recycling summary */}
          <Panel title="Recycling summary" description="Recorded by the operator after processing">
            {recycling.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-line py-8 text-center">
                <Leaf className="h-5 w-5 text-moss" />
                <p className="text-xs font-semibold text-ink/70">Recycling details will appear after payment &amp; processing.</p>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {recycling.map((record) => (
                    <div key={record._id} className="rounded-2xl bg-cream p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-bold text-ink">{record.categoryName}</p>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide", record.status === "PROCESSED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>{record.status}</span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                        <div><p className="text-muted">Collected</p><p className="font-bold">{kg(record.collectedWeight)}</p></div>
                        <div><p className="text-muted">Recyclable</p><p className="font-bold text-emerald-700">{kg(record.recyclableWeight)}</p></div>
                        <div><p className="text-muted">Non-recyclable</p><p className="font-bold text-clay">{kg(record.nonRecyclableWeight)}</p></div>
                      </div>
                      {(record.center || record.notes) && (
                        <p className="mt-2 text-[10.5px] text-muted">
                          {record.center && <>Center: <span className="font-semibold text-ink/70">{record.center.name}</span>. </>}
                          {record.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-forest px-4 py-3 text-cream">
                  <span className="text-[11px] font-semibold text-cream/70">Recycled {kg(recyclable)} · Non-recyclable {kg(nonRecyclable)}</span>
                  <span className="font-display text-sm font-bold text-lime">{recycling.length}/{request.categories.length} done</span>
                </div>
              </>
            )}
          </Panel>

          {/* Payments */}
          <Panel title="Payments" description="Transactions linked to this request">
            {payments.length === 0 ? (
              <p className="text-xs text-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((payment) => (
                  <li key={payment.transactionId} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-[12px] font-bold text-ink">{payment.transactionId}</p>
                      <p className="text-[10.5px] text-muted">{formatDate(payment.createdAt, true)} · {payment.method}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[13px] font-bold">{BDT(payment.amount)}</span>
                      <PaymentBadge status={payment.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Sidebar */}
        <div className="min-w-0 space-y-4">
          <Panel title="Progress">
            <StatusTimeline request={request} />
          </Panel>

          <Panel title="Pickup information">
            <ul className="space-y-3 text-[12.5px]">
              <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">{request.pickupAddress}</p><p className="text-[11px] text-muted">{request.area?.name}{request.area?.name ? ", " : ""}{request.city}</p></div></li>
              <li className="flex gap-2.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">Preferred: {formatDate(request.preferredDate)} · {request.preferredTimeSlot}</p>{request.scheduledDate && <p className="text-[11px] text-emerald-700">Confirmed: {formatDate(request.scheduledDate)} · {request.scheduledTimeSlot}</p>}</div></li>
              {request.instructions && <li className="flex gap-2.5"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><p className="text-[11.5px] text-muted">{request.instructions}</p></li>}
            </ul>
          </Panel>

          <Panel title="Assigned operator">
            {request.assignedOperator ? (
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-sm font-bold text-lime">
                  {request.assignedOperator.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-ink">{request.assignedOperator.name}</p>
                  <p className="truncate text-[11px] text-muted">{request.assignedOperator.phone || request.assignedOperator.email}</p>
                  {request.assignedOperator.phone && (
                    <a href={`tel:${request.assignedOperator.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-moss"><Phone className="h-2.5 w-2.5" /> Call operator</a>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-xs text-muted"><UserRound className="h-4 w-4" /> An operator will be assigned after approval.</div>
            )}
          </Panel>

          {request.collectionNotes && (
            <Panel title="Collection notes">
              <p className="text-[12px] leading-relaxed text-muted">{request.collectionNotes}</p>
            </Panel>
          )}

          {request.status === "COMPLETED" && (
            <div className="flex items-start gap-2.5 rounded-3xl bg-lime-soft p-4 text-forest">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-bold">Fully recycled 🎉</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-forest/70">Thank you! Your waste was collected, paid for and processed. You kept {kg(recyclable)} out of landfill.</p>
              </div>
            </div>
          )}

          <Panel title="Quick facts">
            <ul className="space-y-2 text-[11.5px] text-muted">
              <li className="flex items-center gap-2"><Truck className="h-3.5 w-3.5 text-moss" /> Collection by an assigned operator only</li>
              <li className="flex items-center gap-2"><ReceiptText className="h-3.5 w-3.5 text-moss" /> Final fee is calculated on the server</li>
              <li className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5 text-moss" /> Last updated {formatDate(request.updatedAt, true)}</li>
            </ul>
          </Panel>
        </div>
      </div>

      {/* Cancel dialog */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this request?"
        description={`${request.requestNumber} will be cancelled and the assigned operator notified.`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep request</Button>
            <Button variant="danger" size="sm" onClick={cancelRequest} loading={cancelling}>Cancel request</Button>
          </>
        }
      >
        <label className="text-[13px] font-semibold text-ink">Reason (optional)</label>
        <Textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="e.g. I moved the pickup to another date" className="mt-2" rows={3} />
      </Modal>
    </div>
  );
}
