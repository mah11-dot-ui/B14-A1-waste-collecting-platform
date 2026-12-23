"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Scale,
  StickyNote,
  Truck,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CollectionRequest, Payment, RecyclingRecord, User } from "@/lib/types";
import { BDT, formatDate, kg } from "@/lib/utils";
import { Alert, Button, ConfirmDialog, Field, Modal, PaymentBadge, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui";
import { Panel } from "@/components/dashboard/widgets";
import { StatusTimeline } from "@/components/dashboard/timeline";

interface DetailResponse {
  request: CollectionRequest;
  payments: Payment[];
  recycling: RecyclingRecord[];
}

export default function AdminRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<DetailResponse | null>(null);
  const [operators, setOperators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [operatorId, setOperatorId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await api<DetailResponse>(`/api/requests/${params.id}`, { auth: true });
      setData(result);
      setOperatorId(result.request.assignedOperator?.id || result.request.assignedOperator?._id || "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this request.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
    api<{ items: (User & { status: string })[] }>("/api/operators", { auth: true })
      .then((result) => setOperators(result.items.filter((o) => o.status === "ACTIVE")))
      .catch((err) => setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load operators." }));
  }, [load]);

  async function approve() {
    if (!data) return;
    if (!operatorId) return setMessage({ type: "error", text: "Select an operator first." });
    setBusy(true);
    setMessage(null);
    try {
      await api(`/api/requests/${data.request._id}/approve`, { method: "PATCH", auth: true, body: { operatorId } });
      setApproveOpen(false);
      setMessage({ type: "success", text: "Request approved and operator assigned. Both parties were notified." });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not approve the request." });
    } finally {
      setBusy(false);
    }
  }

  async function cancelRequest() {
    if (!data) return;
    setCancelling(true);
    try {
      await api(`/api/requests/${data.request._id}/cancel`, { method: "PATCH", auth: true, body: { reason: "Cancelled by administrator before collection." } });
      setCancelOpen(false);
      setMessage({ type: "success", text: "Request cancelled. The customer and operator were notified." });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not cancel the request." });
    } finally {
      setCancelling(false);
    }
  }

  async function reject() {
    if (!data) return;
    if (!reason.trim()) return setMessage({ type: "error", text: "Rejection reason is required." });
    setBusy(true);
    setMessage(null);
    try {
      await api(`/api/requests/${data.request._id}/reject`, { method: "PATCH", auth: true, body: { reason } });
      setRejectOpen(false);
      setMessage({ type: "success", text: "Request rejected and customer notified." });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not reject the request." });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="space-y-4"><Skeleton className="h-24 rounded-3xl" /><div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]"><Skeleton className="h-96 rounded-3xl" /><Skeleton className="h-96 rounded-3xl" /></div></div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="font-display text-xl font-bold text-ink">Request unavailable</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link href="/admin/requests" className="mt-5 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream">Back to requests</Link>
      </div>
    );
  }

  const { request, payments, recycling } = data;
  const customer = request.customer;
  const operator = request.assignedOperator;
  const canApprove = ["REQUESTED", "APPROVED"].includes(request.status);
  const recyclable = recycling.reduce((sum, r) => sum + r.recyclableWeight, 0);
  const nonRecyclable = recycling.reduce((sum, r) => sum + r.nonRecyclableWeight, 0);

  return (
    <div>
      <Link href="/admin/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to collection requests
      </Link>

      <div className="mt-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">{request.requestNumber}</h1>
              <StatusBadge status={request.status} />
              <PaymentBadge status={request.paymentStatus} />
            </div>
            <p className="mt-1 text-xs text-muted">Submitted {formatDate(request.createdAt, true)} by <span className="font-semibold text-ink">{customer?.name}</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canApprove && (
              <Button size="sm" className="h-9" onClick={() => setApproveOpen(true)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> {request.assignedOperator ? "Reassign operator" : "Approve & assign"}
              </Button>
            )}
            {canApprove && (
              <Button size="sm" variant="outline" className="h-9 border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setRejectOpen(true)}>
                <XCircle className="h-3.5 w-3.5" /> Reject
              </Button>
            )}
            {request.status === "SCHEDULED" && (
              <Button size="sm" variant="outline" className="h-9 border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setCancelOpen(true)}>
                <XCircle className="h-3.5 w-3.5" /> Cancel request
              </Button>
            )}
          </div>
        </div>
      </div>

      {message && <div className="mt-4"><Alert variant={message.type}>{message.text}</Alert></div>}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Panel title="Waste details" description="Prices are snapshotted when the customer submits">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-[12.5px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-muted">
                    <th className="pb-2 font-bold">Category</th>
                    <th className="pb-2 text-right font-bold">Est. weight</th>
                    <th className="pb-2 text-right font-bold">Actual weight</th>
                    <th className="pb-2 text-right font-bold">Unit price</th>
                    <th className="pb-2 text-right font-bold">Final line</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {request.categories.map((item) => (
                    <tr key={item._id}>
                      <td className="py-2.5 font-semibold text-ink">{item.name}</td>
                      <td className="py-2.5 text-right text-muted">{kg(item.estimatedWeight)}</td>
                      <td className="py-2.5 text-right font-semibold">{item.actualWeight != null ? kg(item.actualWeight) : "—"}</td>
                      <td className="py-2.5 text-right">{BDT(item.unitPrice)}</td>
                      <td className="py-2.5 text-right font-semibold">{item.actualWeight != null ? BDT(item.actualWeight * item.unitPrice) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs sm:grid-cols-4">
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Estimated fee</p><p className="mt-0.5 font-bold text-ink">{BDT(request.estimatedFee)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Final fee</p><p className="mt-0.5 font-bold text-forest">{request.finalFee != null ? BDT(request.finalFee) : "Pending"}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Est. weight</p><p className="mt-0.5 font-bold text-ink">{kg(request.estimatedTotalWeight)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-muted">Actual weight</p><p className="mt-0.5 font-bold text-ink">{request.actualTotalWeight ? kg(request.actualTotalWeight) : "—"}</p></div>
            </div>
          </Panel>

          <Panel title="Payments">
            {payments.length === 0 ? (
              <p className="text-xs text-muted">No payments recorded for this request.</p>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-[12px] font-bold text-ink">{payment.transactionId}</p>
                      <p className="text-[10.5px] text-muted">{formatDate(payment.createdAt, true)} · {payment.method} · {payment.provider}</p>
                    </div>
                    <div className="flex items-center gap-3"><span className="text-[13px] font-bold">{BDT(payment.amount)}</span><PaymentBadge status={payment.status} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recycling records" description={`${recycling.length} of ${request.categories.length} categories recorded`}>
            {recycling.length === 0 ? (
              <p className="text-xs text-muted">No recycling information yet.</p>
            ) : (
              <>
                <div className="space-y-2.5">
                  {recycling.map((record) => (
                    <div key={record._id} className="rounded-2xl bg-cream p-3.5 text-[11.5px]">
                      <div className="flex items-center justify-between">
                        <p className="text-[13px] font-bold text-ink">{record.categoryName}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${record.status === "PROCESSED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{record.status}</span>
                      </div>
                      <p className="mt-1 text-muted">Collected {kg(record.collectedWeight)} · Recyclable <span className="font-semibold text-emerald-700">{kg(record.recyclableWeight)}</span> · Non-recyclable <span className="font-semibold text-clay">{kg(record.nonRecyclableWeight)}</span></p>
                      {record.center && <p className="mt-0.5 text-[10.5px] text-muted">Center: {record.center.name}</p>}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-forest px-4 py-3 text-cream">
                  <span className="text-[11px] font-semibold text-cream/70">Recycled {kg(recyclable)} · Non-recyclable {kg(nonRecyclable)}</span>
                  <span className="font-display text-sm font-bold text-lime">{recycling.length}/{request.categories.length}</span>
                </div>
              </>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-4">
          <Panel title="Progress"><StatusTimeline request={request} /></Panel>

          <Panel title="Customer">
            <div className="space-y-1.5 text-[12px]">
              <p className="flex items-center gap-2 font-bold text-ink"><UserRound className="h-3.5 w-3.5 text-moss" /> {customer?.name}</p>
              <p className="flex items-center gap-2 text-muted"><Mail className="h-3.5 w-3.5 text-moss" /> {customer?.email}</p>
              {customer?.phone && <p className="flex items-center gap-2 text-muted"><Phone className="h-3.5 w-3.5 text-moss" /> {customer.phone}</p>}
            </div>
          </Panel>

          <Panel title="Pickup information">
            <ul className="space-y-3 text-[12.5px]">
              <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">{request.pickupAddress}</p><p className="text-[11px] text-muted">{request.area?.name}{request.area?.name ? ", " : ""}{request.city}</p></div></li>
              <li className="flex gap-2.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">Preferred: {formatDate(request.preferredDate)} · {request.preferredTimeSlot}</p>{request.scheduledDate && <p className="text-[11px] text-emerald-700">Scheduled: {formatDate(request.scheduledDate)} · {request.scheduledTimeSlot}</p>}</div></li>
              {request.instructions && <li className="flex gap-2.5"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><p className="text-[11.5px] text-muted">{request.instructions}</p></li>}
            </ul>
          </Panel>

          <Panel title="Assigned operator">
            {operator ? (
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-sm font-bold text-lime">{operator.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-ink">{operator.name}</p>
                  <p className="truncate text-[11px] text-muted">{operator.phone || operator.email}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted"><Users className="h-4 w-4" /> Not assigned yet.</div>
            )}
          </Panel>

          {request.rejectionReason && (
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-[11.5px] text-rose-700">
              <p className="font-bold">Rejected</p>
              <p className="mt-0.5">{request.rejectionReason}</p>
            </div>
          )}

          <Panel title="Quick facts">
            <ul className="space-y-2 text-[11.5px] text-muted">
              <li className="flex items-center gap-2"><Scale className="h-3.5 w-3.5 text-moss" /> Final fee is server-calculated</li>
              <li className="flex items-center gap-2"><Truck className="h-3.5 w-3.5 text-moss" /> Collection by the assigned operator only</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-moss" /> Last updated {formatDate(request.updatedAt, true)}</li>
            </ul>
          </Panel>
        </div>
      </div>

      {/* Approve modal */}
      <Modal
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        title={request.assignedOperator ? "Reassign operator" : "Approve request & assign operator"}
        description={`${request.requestNumber} · ${customer?.name}`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setApproveOpen(false)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={approve} loading={busy}>{request.assignedOperator ? "Reassign" : "Approve request"}</Button>
          </>
        }
      >
        <Field label="Active operator" required>
          <Select value={operatorId} onChange={(e) => setOperatorId(e.target.value)}>
            <option value="">Select an operator</option>
            {operators.map((op) => <option key={op.id} value={op.id}>{op.name} · {op.email}</option>)}
          </Select>
        </Field>
        {operators.length === 0 && <Alert variant="error" className="mt-3">No active operators available. Create one in Operators first.</Alert>}
        <p className="mt-3 rounded-xl bg-cream px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
          The customer and the operator will both be notified. The operator will confirm the pickup schedule next.
        </p>
      </Modal>

      {/* Reject modal */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject this request?"
        description={`${request.requestNumber} · ${customer?.name}`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setRejectOpen(false)} disabled={busy}>Keep request</Button>
            <Button variant="danger" size="sm" onClick={reject} loading={busy}>Reject request</Button>
          </>
        }
      >
        <Field label="Rejection reason" required>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Pickup address is outside the active service area." />
        </Field>
        <p className="mt-3 text-[11px] text-muted">The customer will see this reason on their request and receive a notification.</p>
      </Modal>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancelRequest}
        loading={cancelling}
        title={`Cancel ${request.requestNumber}?`}
        description="The pickup has not been collected yet. The customer and the assigned operator will be notified."
        confirmLabel="Cancel request"
      />
    </div>
  );
}
