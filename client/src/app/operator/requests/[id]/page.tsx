"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  MapPin,
  Phone,
  Recycle,
  Scale,
  StickyNote,
  Truck,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import type { CollectionRequest, RecyclingRecord } from "@/lib/types";
import { BDT, cn, formatDate, kg, TIME_SLOTS, toInputDate } from "@/lib/utils";
import { Alert, Button, Field, Input, PaymentBadge, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui";
import { useToday } from "@/components/year";
import { Panel } from "@/components/dashboard/widgets";
import { StatusTimeline } from "@/components/dashboard/timeline";

interface DetailResponse {
  request: CollectionRequest;
  recycling: RecyclingRecord[];
}

export default function OperatorRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const today = useToday();
  const [data, setData] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // scheduling
  const [schedule, setSchedule] = useState({ date: "", slot: "" });
  // collection
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [proof, setProof] = useState("");
  const [uploading, setUploading] = useState(false);
  const [notes, setNotes] = useState("");
  const [collectedDate, setCollectedDate] = useState("");

  useEffect(() => {
    if (today) setCollectedDate((d) => d || today);
  }, [today]);

  const load = useCallback(async () => {
    try {
      const result = await api<DetailResponse>(`/api/requests/${params.id}`, { auth: true });
      setData(result);
      setWeights(Object.fromEntries(result.request.categories.map((c) => [c._id, c.actualWeight != null ? String(c.actualWeight) : ""])));
      setSchedule({
        date: toInputDate(result.request.scheduledDate || result.request.preferredDate),
        slot: result.request.scheduledTimeSlot || result.request.preferredTimeSlot,
      });
      setProof(result.request.collectionProof || "");
      setNotes(result.request.collectionNotes || "");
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

  async function act(action: () => Promise<void>, successText: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ type: "success", text: successText });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Action failed." });
    } finally {
      setBusy(false);
    }
  }

  async function uploadProof(file: File) {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    setUploading(true);
    try {
      const result = await api<{ url: string }>("/api/upload", { method: "POST", body: fd, auth: true });
      setProof(result.url);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setUploading(false);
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
        <Link href="/operator/requests" className="mt-5 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream">Back to assigned requests</Link>
      </div>
    );
  }

  const { request, recycling } = data;
  const customer = request.customer;
  const processedCount = recycling.filter((r) => r.status === "PROCESSED").length;
  const processedPercent = request.categories.length ? Math.round((processedCount / request.categories.length) * 100) : 0;
  const canSchedule = request.status === "APPROVED";
  const canCollect = request.status === "SCHEDULED";
  const canConfirmFee = request.status === "COLLECTED";
  const canRecycle = request.status === "PAID";
  const liveFee = request.categories.reduce((sum, item) => sum + (Number(weights[item._id]) || 0) * item.unitPrice, 0);

  return (
    <div>
      <Link href="/operator/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to assigned requests
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">{request.requestNumber}</h1>
            <StatusBadge status={request.status} />
            <PaymentBadge status={request.paymentStatus} />
          </div>
          <p className="mt-1 text-xs text-muted">Customer: <span className="font-semibold text-ink">{customer?.name}</span> · Created {formatDate(request.createdAt, true)}</p>
        </div>
        <div className="rounded-2xl bg-cream px-4 py-2.5 text-right">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Final fee</p>
          <p className="font-display text-lg font-bold text-forest">{request.finalFee != null ? BDT(request.finalFee) : "Pending"}</p>
        </div>
      </div>

      {message && <div className="mt-4"><Alert variant={message.type}>{message.text}</Alert></div>}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="min-w-0 space-y-4">
          {/* Action panel */}
          {canSchedule && (
            <Panel title="Step 1 · Confirm pickup schedule" description="Agree a date and time slot with the customer">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Pickup date" required>
                  <Input type="date" min={today || undefined} value={schedule.date} onChange={(e) => setSchedule({ ...schedule, date: e.target.value })} />
                </Field>
                <Field label="Time slot" required>
                  <Select value={schedule.slot} onChange={(e) => setSchedule({ ...schedule, slot: e.target.value })}>
                    <option value="">Select a slot</option>
                    {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </Select>
                </Field>
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  size="sm"
                  loading={busy}
                  onClick={() => act(() => api(`/api/requests/${request._id}/schedule`, { method: "PATCH", auth: true, body: { date: schedule.date, timeSlot: schedule.slot } }), "Pickup scheduled. The customer has been notified.")}
                >
                  <CalendarDays className="h-3.5 w-3.5" /> Save schedule
                </Button>
              </div>
            </Panel>
          )}

          {(canCollect || request.status === "COLLECTED") && (
            <Panel title="Step 2 · Record waste collection" description="Enter the actual weight for every category">
              <div className="space-y-3">
                {request.categories.map((item) => (
                  <div key={item._id} className="rounded-2xl border border-line p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-bold text-ink">{item.name}</p>
                      <p className="text-[10.5px] text-muted">{BDT(item.unitPrice)}/kg · estimated {kg(item.estimatedWeight)}</p>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Scale className="h-4 w-4 text-moss" />
                      <Input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="Actual weight (kg)"
                        value={weights[item._id] || ""}
                        disabled={!canCollect}
                        onChange={(e) => setWeights({ ...weights, [item._id]: e.target.value })}
                        className="h-9 max-w-48 text-xs"
                      />
                      <span className="text-[11px] font-semibold text-muted">= {BDT((Number(weights[item._id]) || 0) * item.unitPrice)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {canCollect && (
                <>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field label="Collection date"><Input type="date" value={collectedDate} onChange={(e) => setCollectedDate(e.target.value)} /></Field>
                    <div>
                      <p className="mb-1.5 text-[13px] font-semibold text-ink">Collection proof <span className="font-normal text-muted">(optional)</span></p>
                      {proof ? (
                        <span className="flex items-center gap-2 rounded-full bg-lime-soft py-1 pl-1 pr-2 text-[11px] font-semibold text-forest">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={resolveImage(proof)} alt="Proof" className="h-6 w-6 rounded-full object-cover" />
                          Proof attached
                          <button onClick={() => setProof("")} aria-label="Remove proof"><X className="h-3 w-3" /></button>
                        </span>
                      ) : (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-moss hover:text-moss">
                          <Camera className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Upload photo"}
                          <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => e.target.files?.[0] && uploadProof(e.target.files[0])} />
                        </label>
                      )}
                    </div>
                  </div>
                  <Field label="Collection notes" hint="optional" className="mt-4">
                    <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything worth recording about this collection..." />
                  </Field>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
                    <p className="text-xs text-muted">Calculated fee: <span className="font-display text-base font-bold text-forest">{BDT(liveFee)}</span></p>
                    <Button
                      size="sm"
                      loading={busy}
                      onClick={() =>
                        act(
                          () =>
                            api(`/api/requests/${request._id}/collect`, {
                              method: "PATCH",
                              auth: true,
                              body: {
                                items: request.categories.map((c) => ({ categoryId: c._id, actualWeight: Number(weights[c._id]) })),
                                collectionProof: proof,
                                collectionNotes: notes,
                                collectedDate,
                              },
                            }),
                          "Collection recorded. The final fee was calculated from actual weights."
                        )
                      }
                    >
                      <Truck className="h-3.5 w-3.5" /> Save collection
                    </Button>
                  </div>
                </>
              )}
            </Panel>
          )}

          {canConfirmFee && (
            <Panel title="Step 3 · Confirm final fee" description="Calculated on the server from actual weights and saved unit prices">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest px-5 py-4 text-cream">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-cream/60">Final collection fee</p>
                  <p className="font-display text-2xl font-bold text-lime">{BDT(request.finalFee)}</p>
                  <p className="mt-0.5 text-[10px] text-cream/50">Actual weight {kg(request.actualTotalWeight)} · cannot be edited manually</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busy}
                  onClick={() => act(() => api(`/api/requests/${request._id}/confirm-fee`, { method: "PATCH", auth: true }), "Fee confirmed. The customer can now pay.")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Confirm &amp; request payment
                </Button>
              </div>
            </Panel>
          )}

          {request.status === "AWAITING_PAYMENT" && (
            <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
              <Clock3 className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <p className="font-bold">Waiting for the customer&apos;s payment</p>
                <p className="mt-0.5 text-amber-700/80">Final fee {BDT(request.finalFee)} has been requested. Recycling can be recorded once the payment is verified.</p>
              </div>
            </div>
          )}

          {canRecycle && (
            <Panel title="Step 4 · Sorting & recycling" description={`${processedCount} of ${request.categories.length} categories processed`}>
              <div className="h-2 overflow-hidden rounded-full bg-cream">
                <div className="h-full rounded-full bg-moss transition-all" style={{ width: `${processedPercent}%` }} />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">Record recyclable and non-recyclable weights for each waste category.</p>
                <div className="flex gap-2">
                  <Link href={`/operator/recycling?request=${request._id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-cream hover:bg-moss">
                    <Recycle className="h-3.5 w-3.5" /> Record recycling
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9"
                    disabled={processedCount < request.categories.length}
                    loading={busy}
                    onClick={() => act(() => api(`/api/requests/${request._id}/complete`, { method: "PATCH", auth: true }), "Request completed. The customer has been notified.")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
                  </Button>
                </div>
              </div>
            </Panel>
          )}

          {/* Waste details */}
          <Panel title="Waste details">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-[12.5px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-muted">
                    <th className="pb-2 font-bold">Category</th>
                    <th className="pb-2 text-right font-bold">Estimated</th>
                    <th className="pb-2 text-right font-bold">Actual</th>
                    <th className="pb-2 text-right font-bold">Unit price</th>
                    <th className="pb-2 text-right font-bold">Final line</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {request.categories.map((item) => (
                    <tr key={item._id}>
                      <td className="py-2.5 font-semibold text-ink">{item.name}{item.description && <span className="block text-[10.5px] font-normal text-muted">{item.description}</span>}</td>
                      <td className="py-2.5 text-right text-muted">{kg(item.estimatedWeight)}</td>
                      <td className="py-2.5 text-right font-semibold">{item.actualWeight != null ? kg(item.actualWeight) : "—"}</td>
                      <td className="py-2.5 text-right">{BDT(item.unitPrice)}</td>
                      <td className="py-2.5 text-right font-semibold">{item.actualWeight != null ? BDT(item.actualWeight * item.unitPrice) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Recycling records */}
          {recycling.length > 0 && (
            <Panel title="Recycling records">
              <div className="space-y-2.5">
                {recycling.map((record) => (
                  <div key={record._id} className="rounded-2xl bg-cream p-3.5 text-[11.5px]">
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-bold text-ink">{record.categoryName}</p>
                      <span className={cn("rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase", record.status === "PROCESSED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>{record.status}</span>
                    </div>
                    <p className="mt-1.5 text-muted">Collected {kg(record.collectedWeight)} · Recyclable <span className="font-semibold text-emerald-700">{kg(record.recyclableWeight)}</span> · Non-recyclable <span className="font-semibold text-clay">{kg(record.nonRecyclableWeight)}</span></p>
                    {record.center && <p className="mt-0.5 text-[10.5px] text-muted">Center: {record.center.name}</p>}
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        {/* Sidebar */}
        <div className="min-w-0 space-y-4">
          <Panel title="Progress"><StatusTimeline request={request} /></Panel>

          <Panel title="Customer">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-sm font-bold text-lime">
                {customer?.name?.split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink">{customer?.name}</p>
                <p className="truncate text-[11px] text-muted">{customer?.email}</p>
                {customer?.phone && <a href={`tel:${customer.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-moss"><Phone className="h-2.5 w-2.5" /> {customer.phone}</a>}
              </div>
            </div>
          </Panel>

          <Panel title="Pickup information">
            <ul className="space-y-3 text-[12.5px]">
              <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">{request.pickupAddress}</p><p className="text-[11px] text-muted">{request.area?.name}{request.area?.name ? ", " : ""}{request.city}</p></div></li>
              <li className="flex gap-2.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><div><p className="font-semibold text-ink">Preferred: {formatDate(request.preferredDate)} · {request.preferredTimeSlot}</p>{request.scheduledDate && <p className="text-[11px] text-emerald-700">Confirmed: {formatDate(request.scheduledDate)} · {request.scheduledTimeSlot}</p>}</div></li>
              {request.instructions && <li className="flex gap-2.5"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-moss" /><p className="text-[11.5px] text-muted">{request.instructions}</p></li>}
            </ul>
          </Panel>

          <Panel title="Fee summary">
            <dl className="space-y-2 text-[12px]">
              <div className="flex justify-between"><dt className="text-muted">Estimated fee</dt><dd className="font-semibold">{BDT(request.estimatedFee)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Final fee</dt><dd className="font-bold text-forest">{request.finalFee != null ? BDT(request.finalFee) : "Pending"}</dd></div>
              <div className="flex justify-between border-t border-line pt-2"><dt className="text-muted">Payment</dt><dd><PaymentBadge status={request.paymentStatus} /></dd></div>
            </dl>
            {request.paymentStatus === "PAID" && <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700"><Wallet className="h-3.5 w-3.5" /> Payment verified</p>}
          </Panel>

          {request.collectionProof && (
            <Panel title="Collection proof">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveImage(request.collectionProof)} alt="Collection proof" className="h-40 w-full rounded-2xl object-cover" />
            </Panel>
          )}

          <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-[11px] text-muted">
            <UserRound className="h-3.5 w-3.5 text-moss" /> Only you and the admin can see this request.
          </div>
        </div>
      </div>
    </div>
  );
}
