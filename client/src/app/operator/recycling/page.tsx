"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Leaf, PackageSearch, Recycle, Scale } from "lucide-react";
import { api } from "@/lib/api";
import type { CollectionRequest, Paginated, RecyclingCenter, RecyclingRecord } from "@/lib/types";
import { BDT, cn, formatDate, kg } from "@/lib/utils";
import { Alert, Button, EmptyState, Field, Input, Select, Skeleton, StatusBadge } from "@/components/ui";

interface RowForm {
  recyclable: string;
  nonRecyclable: string;
  centerId: string;
  notes: string;
}

export default function OperatorRecyclingPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CollectionRequest | null>(null);
  const [records, setRecords] = useState<RecyclingRecord[]>([]);
  const [forms, setForms] = useState<Record<string, RowForm>>({});
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [savingRow, setSavingRow] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadList = useCallback(async () => {
    try {
      const [requestData, centerData] = await Promise.all([
        api<Paginated<CollectionRequest>>("/api/requests?status=PAID,COMPLETED&limit=50", { auth: true }),
        api<{ items: RecyclingCenter[] }>("/api/recycling/centers?active=true"),
      ]);
      setRequests(requestData.items);
      setCenters(centerData.items);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your recycling queue.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadList();
    // Preselect via ?request= without needing a Suspense boundary.
    const requested = new URLSearchParams(window.location.search).get("request");
    if (requested) setSelectedId(requested);
  }, [loadList]);

  const loadDetail = useCallback(async (id: string) => {
    setLoadingDetail(true);
    setMessage(null);
    try {
      const data = await api<{ request: CollectionRequest; recycling: RecyclingRecord[] }>(`/api/requests/${id}`, { auth: true });
      setDetail(data.request);
      setRecords(data.recycling);
      const nextForms: Record<string, RowForm> = {};
      for (const item of data.request.categories) {
        const existing = data.recycling.find((r) => String(r.category) === String(item.category));
        nextForms[item._id] = existing
          ? { recyclable: String(existing.recyclableWeight), nonRecyclable: String(existing.nonRecyclableWeight), centerId: existing.center?._id || "", notes: existing.notes || "" }
          : { recyclable: String(item.actualWeight ?? 0), nonRecyclable: "0", centerId: "", notes: "" };
      }
      setForms(nextForms);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load the request." });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function saveRow(itemId: string, categoryId: string, collected: number) {
    if (!detail) return;
    const form = forms[itemId];
    const recyclable = Number(form.recyclable);
    const nonRecyclable = Number(form.nonRecyclable);
    if (!Number.isFinite(recyclable) || !Number.isFinite(nonRecyclable) || recyclable < 0 || nonRecyclable < 0) {
      return setMessage({ type: "error", text: "Enter valid recyclable and non-recyclable weights." });
    }
    if (Math.abs(recyclable + nonRecyclable - collected) > 0.01) {
      return setMessage({ type: "error", text: `Recyclable + non-recyclable must equal ${collected} kg for this category.` });
    }
    setSavingRow(itemId);
    setMessage(null);
    try {
      await api("/api/recycling", {
        method: "POST",
        auth: true,
        body: {
          requestId: detail._id,
          categoryId,
          recyclableWeight: recyclable,
          nonRecyclableWeight: nonRecyclable,
          centerId: form.centerId || undefined,
          notes: form.notes,
          status: "PROCESSED",
        },
      });
      setMessage({ type: "success", text: "Recycling information saved." });
      await loadDetail(detail._id);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not save recycling info." });
    } finally {
      setSavingRow(null);
    }
  }

  async function completeRequest() {
    if (!detail) return;
    setCompleting(true);
    setMessage(null);
    try {
      await api(`/api/requests/${detail._id}/complete`, { method: "PATCH", auth: true });
      setMessage({ type: "success", text: "Request marked as completed. Great work!" });
      await loadDetail(detail._id);
      await loadList();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not complete the request." });
    } finally {
      setCompleting(false);
    }
  }

  const processed = records.filter((r) => r.status === "PROCESSED").length;
  const allProcessed = detail ? processed >= detail.categories.length : false;
  const processedPercent = detail && detail.categories.length ? Math.round((processed / detail.categories.length) * 100) : 0;

  return (
    <div>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Operator workspace</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Sorting &amp; recycling</h1>
        <p className="mt-1.5 text-[13px] text-muted">Record recyclable and non-recyclable weights for paid requests you collected.</p>
      </div>

      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        {/* Request queue */}
        <aside className="h-fit rounded-3xl border border-line bg-white p-3 lg:sticky lg:top-24">
          <p className="px-2 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Paid requests ({requests.length})</p>
          {loadingList ? (
            <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : requests.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted">No paid requests yet. Once a customer pays, the request appears here.</p>
          ) : (
            <ul className="max-h-[28rem] space-y-1.5 overflow-y-auto pr-1">
              {requests.map((request) => (
                <li key={request._id}>
                  <button
                    onClick={() => setSelectedId(request._id)}
                    className={cn(
                      "w-full rounded-2xl border p-3 text-left transition",
                      selectedId === request._id ? "border-moss bg-lime-soft/50" : "border-line hover:border-moss/40 hover:bg-cream/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-bold text-ink">{request.requestNumber}</p>
                      <StatusBadge status={request.status} />
                    </div>
                    <p className="mt-1 truncate text-[10.5px] text-muted">{request.customer?.name} · {kg(request.actualTotalWeight)} · {BDT(request.finalFee)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Detail */}
        <div className="min-w-0">
          {!selectedId ? (
            <div className="rounded-3xl border border-line bg-white p-6">
              <EmptyState icon={<Recycle className="h-5 w-5" />} title="Select a request" description="Pick a paid request from the queue to record its recycling details." />
            </div>
          ) : loadingDetail || !detail ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-ink">{detail.requestNumber}</h2>
                    <StatusBadge status={detail.status} />
                  </div>
                  <p className="mt-1 text-[11.5px] text-muted">{detail.customer?.name} · collected {formatDate(detail.collectedAt)} · {kg(detail.actualTotalWeight)} actual weight</p>
                </div>
                <Link href={`/operator/requests/${detail._id}`} className="text-[11px] font-bold text-moss underline underline-offset-4 hover:text-forest">Open full request →</Link>
              </div>

              <div className="rounded-3xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink">Processing progress</p>
                  <p className="text-[11px] font-semibold text-moss">{processed}/{detail.categories.length} categories processed</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
                  <div className="h-full rounded-full bg-moss transition-all duration-500" style={{ width: `${processedPercent}%` }} />
                </div>
                {detail.status === "PAID" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-muted">{allProcessed ? "All categories processed - you can complete this request." : "Complete every category to finish this request."}</p>
                    <Button size="sm" variant="secondary" className="h-9" disabled={!allProcessed} loading={completing} onClick={completeRequest}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark request completed
                    </Button>
                  </div>
                )}
                {detail.status === "COMPLETED" && (
                  <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> This request is completed and closed.</p>
                )}
              </div>

              {message && <Alert variant={message.type}>{message.text}</Alert>}

              {detail.categories.map((item) => {
                const form = forms[item._id] || { recyclable: "", nonRecyclable: "", centerId: "", notes: "" };
                const collected = item.actualWeight ?? 0;
                const total = (Number(form.recyclable) || 0) + (Number(form.nonRecyclable) || 0);
                const mismatch = Math.abs(total - collected) > 0.01;
                const record = records.find((r) => String(r.category) === String(item.category));
                return (
                  <div key={item._id} className="rounded-3xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-soft text-forest"><Leaf className="h-4 w-4" /></span>
                        <div>
                          <p className="text-[13px] font-bold text-ink">{item.name}</p>
                          <p className="text-[10.5px] text-muted">Collected weight: <span className="font-semibold text-ink">{kg(collected)}</span></p>
                        </div>
                      </div>
                      {record && <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700"><CheckCircle2 className="h-3 w-3" /> {record.status}</span>}
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Field label="Recyclable (kg)" required>
                        <Input type="number" min="0" step="0.1" value={form.recyclable} onChange={(e) => setForms({ ...forms, [item._id]: { ...form, recyclable: e.target.value } })} />
                      </Field>
                      <Field label="Non-recyclable (kg)" required>
                        <Input type="number" min="0" step="0.1" value={form.nonRecyclable} onChange={(e) => setForms({ ...forms, [item._id]: { ...form, nonRecyclable: e.target.value } })} />
                      </Field>
                      <Field label="Recycling center" hint="optional">
                        <Select value={form.centerId} onChange={(e) => setForms({ ...forms, [item._id]: { ...form, centerId: e.target.value } })}>
                          <option value="">Not selected</option>
                          {centers.map((center) => <option key={center._id} value={center._id}>{center.name}</option>)}
                        </Select>
                      </Field>
                      <Field label="Processing notes" hint="optional">
                        <Input value={form.notes} onChange={(e) => setForms({ ...forms, [item._id]: { ...form, notes: e.target.value } })} placeholder="Sorted, cleaned..." />
                      </Field>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className={cn("flex items-center gap-1.5 text-[11px] font-semibold", mismatch ? "text-rose-600" : "text-emerald-700")}>
                        <Scale className="h-3.5 w-3.5" />
                        {mismatch ? `Entered ${total.toFixed(1)} kg but collected ${collected} kg` : "Weights match the collected amount"}
                      </p>
                      <Button size="sm" className="h-8 text-[11px]" disabled={mismatch || detail.status === "COMPLETED"} loading={savingRow === item._id} onClick={() => saveRow(item._id, item.category as string, collected)}>
                        Save record
                      </Button>
                    </div>
                  </div>
                );
              })}

              {detail.categories.length === 0 && (
                <div className="rounded-3xl border border-line bg-white p-6"><EmptyState icon={<PackageSearch className="h-5 w-5" />} title="No categories on this request" /></div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
