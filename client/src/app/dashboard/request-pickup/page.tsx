"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ImagePlus,
  MapPin,
  Scale,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import type { Area, Category, CollectionRequest } from "@/lib/types";
import { BDT, categoryEmoji, cn, kg, TIME_SLOTS } from "@/lib/utils";
import { Alert, Button, Field, Input, Select, Skeleton, Textarea } from "@/components/ui";
import { useToday } from "@/components/year";

interface SelectedItem {
  categoryId: string;
  name: string;
  pricePerKg: number;
  estimatedWeight: string;
  description: string;
  image: string;
  uploading?: boolean;
}

const STEPS = [
  { n: 1, label: "Categories" },
  { n: 2, label: "Quantities" },
  { n: 3, label: "Pickup" },
  { n: 4, label: "Review" },
];

export default function RequestPickupPage() {
  const today = useToday();
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<Record<string, SelectedItem>>({});
  const [pickup, setPickup] = useState({ address: "", areaId: "", date: "", slot: "", instructions: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CollectionRequest | null>(null);

  useEffect(() => {
    Promise.all([
      api<{ items: Category[] }>("/api/categories?active=true"),
      api<{ items: Area[] }>("/api/areas?active=true"),
    ])
      .then(([cats, areaData]) => {
        setCategories(cats.items);
        setAreas(areaData.items);
      })
      .catch(() => setLoadError("Could not load categories or service areas. Make sure the API is running and try again."))
      .finally(() => setLoading(false));
  }, []);

  const items = Object.values(selected);

  const totals = useMemo(() => {
    const weight = items.reduce((sum, item) => sum + (Number(item.estimatedWeight) || 0), 0);
    const fee = items.reduce((sum, item) => sum + (Number(item.estimatedWeight) || 0) * item.pricePerKg, 0);
    return { weight, fee };
  }, [items]);

  const toggleCategory = (category: Category) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[category._id]) delete next[category._id];
      else next[category._id] = { categoryId: category._id, name: category.name, pricePerKg: category.pricePerKg, estimatedWeight: "", description: "", image: "" };
      return next;
    });
    setErrors({});
  };

  const patchItem = (id: string, patch: Partial<SelectedItem>) =>
    setSelected((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  async function uploadImage(id: string, file: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setErrors((e) => ({ ...e, [id]: "Only JPG, PNG, WEBP or GIF images are allowed." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((e) => ({ ...e, [id]: "Image must be smaller than 5 MB." }));
      return;
    }
    const formData = new FormData();
    formData.append("image", file);
    patchItem(id, { uploading: true });
    try {
      const data = await api<{ url: string }>("/api/upload", { method: "POST", body: formData, auth: true });
      patchItem(id, { image: data.url, uploading: false });
    } catch (err) {
      patchItem(id, { uploading: false });
      setErrors((e) => ({ ...e, [id]: err instanceof Error ? err.message : "Upload failed." }));
    }
  }

  function validateStep(current: number): boolean {
    const nextErrors: Record<string, string> = {};
    if (current === 1 && !items.length) nextErrors.categories = "Select at least one waste category to continue.";
    if (current === 2) {
      if (!items.length) nextErrors.categories = "Select at least one waste category to continue.";
      items.forEach((item) => {
        const weight = Number(item.estimatedWeight);
        if (!item.estimatedWeight || !Number.isFinite(weight) || weight <= 0) nextErrors[item.categoryId] = "Enter an estimated weight greater than 0.";
      });
    }
    if (current === 3) {
      if (!pickup.address.trim()) nextErrors.address = "Pickup address is required.";
      if (!pickup.areaId) nextErrors.areaId = "Select a service area.";
      if (!pickup.date) nextErrors.date = "Choose a preferred pickup date.";
      else if (new Date(pickup.date) < new Date(new Date().toDateString())) nextErrors.date = "The date cannot be in the past.";
      if (!pickup.slot) nextErrors.slot = "Choose a time slot.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, 4));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!items.length) {
      setStep(1);
      setErrors({ categories: "Select at least one waste category before submitting." });
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const area = areas.find((a) => a._id === pickup.areaId);
      const data = await api<{ request: CollectionRequest }>("/api/requests", {
        method: "POST",
        auth: true,
        body: {
          categories: items.map((item) => ({
            categoryId: item.categoryId,
            estimatedWeight: Number(item.estimatedWeight),
            description: item.description,
            image: item.image,
          })),
          pickupAddress: pickup.address,
          areaId: pickup.areaId,
          city: area?.city || "",
          preferredDate: pickup.date,
          preferredTimeSlot: pickup.slot,
          instructions: pickup.instructions,
        },
      });
      setCreated(data.request);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit your request.");
    } finally {
      setSubmitting(false);
    }
  }

  /* ------------------------------- Success ------------------------------- */
  if (created) {
    return (
      <div className="mx-auto max-w-xl py-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime text-forest">
          <Check className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">Request submitted!</h1>
        <p className="mt-2 text-sm text-muted">
          Your request <span className="font-bold text-forest">{created.requestNumber}</span> is now waiting for admin approval.
          You will get a notification at every step.
        </p>
        <div className="mt-6 grid gap-2.5 rounded-3xl border border-line bg-white p-5 text-left text-sm">
          <div className="flex justify-between"><span className="text-muted">Estimated weight</span><span className="font-semibold">{kg(created.estimatedTotalWeight)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Estimated fee</span><span className="font-semibold">{BDT(created.estimatedFee)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Pickup</span><span className="max-w-[60%] text-right font-semibold">{created.preferredTimeSlot} · {new Date(created.preferredDate).toLocaleDateString("en-GB")}</span></div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/requests/${created._id}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">View request <ArrowRight className="h-3.5 w-3.5" /></Link>
          <Link href="/dashboard" className="inline-flex h-10 items-center rounded-full border border-forest/25 px-5 text-xs font-semibold text-forest hover:bg-forest/5">Back to dashboard</Link>
          <button
            onClick={() => {
              setCreated(null);
              setSelected({});
              setPickup({ address: "", areaId: "", date: "", slot: "", instructions: "" });
              setStep(1);
            }}
            className="inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold text-moss hover:bg-forest/5"
          >
            New request
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Customer dashboard</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Request a waste pickup</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-muted">Select what you want collected, estimate the weight and choose a pickup slot. You will review everything before submitting.</p>
      </div>

      {/* Stepper */}
      <div className="mb-6 flex items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 no-scrollbar">
        {STEPS.map((s) => {
          const done = step > s.n;
          const active = step === s.n;
          return (
            <div key={s.n} className={cn("flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-[11px] font-bold whitespace-nowrap", active ? "bg-forest text-cream" : done ? "text-moss" : "text-stone-400")}>
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", active ? "bg-lime text-forest" : done ? "bg-moss text-white" : "bg-stone-100")}>
                {done ? <Check className="h-3 w-3" /> : s.n}
              </span>
              {s.label}
            </div>
          );
        })}
      </div>

      {loadError && <Alert variant="error" className="mb-4">{loadError}</Alert>}

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : (
            <>
              {/* Step 1 */}
              {step === 1 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Select waste categories</h2>
                  <p className="mt-1 text-xs text-muted">You can select multiple categories in one request.</p>
                  {errors.categories && <Alert variant="error" className="mt-3">{errors.categories}</Alert>}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {categories.map((category) => {
                      const active = Boolean(selected[category._id]);
                      return (
                        <button
                          key={category._id}
                          type="button"
                          onClick={() => toggleCategory(category)}
                          className={cn(
                            "group relative flex items-center gap-3 rounded-2xl border p-3 text-left transition",
                            active ? "border-moss bg-lime-soft/50 ring-2 ring-moss/20" : "border-line hover:border-moss/40 hover:bg-cream/60"
                          )}
                        >
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sand text-2xl">
                            {category.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={resolveImage(category.image)} alt="" className="h-full w-full object-cover" />
                            ) : (
                              categoryEmoji(category.name)
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-bold text-ink">{category.name}</span>
                            <span className="block text-[11px] text-muted">{BDT(category.pricePerKg)} / kg</span>
                          </span>
                          <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", active ? "border-moss bg-moss text-white" : "border-line bg-white text-transparent")}>
                            <Check className="h-3 w-3" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!categories.length && <p className="mt-4 text-sm text-muted">No active categories are available right now.</p>}
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Estimated quantities</h2>
                  <p className="mt-1 text-xs text-muted">This is only for initial pricing. The operator records the actual weight after collection.</p>
                  <div className="mt-4 space-y-5">
                    {items.map((item) => (
                      <div key={item.categoryId} className="rounded-2xl border border-line p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-ink">{item.name} <span className="ml-1 text-[11px] font-medium text-muted">({BDT(item.pricePerKg)}/kg)</span></p>
                          <button onClick={() => { const next = { ...selected }; delete next[item.categoryId]; setSelected(next); }} className="rounded-full p-1 text-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove ${item.name}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-[9rem_1fr]">
                          <Field label="Est. weight (kg)" error={errors[item.categoryId]} required>
                            <Input type="number" min="0.5" step="0.5" placeholder="0.0" value={item.estimatedWeight} onChange={(e) => patchItem(item.categoryId, { estimatedWeight: e.target.value })} />
                          </Field>
                          <Field label="Description" hint="optional">
                            <Input placeholder="e.g. 20 bottles, old newspapers..." value={item.description} onChange={(e) => patchItem(item.categoryId, { description: e.target.value })} />
                          </Field>
                        </div>
                        <div className="mt-3 flex items-center gap-2.5">
                          {item.image ? (
                            <span className="flex items-center gap-2 rounded-full bg-lime-soft py-1 pl-1 pr-2 text-[11px] font-semibold text-forest">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={resolveImage(item.image)} alt="Waste" className="h-6 w-6 rounded-full object-cover" />
                              Image attached
                              <button onClick={() => patchItem(item.categoryId, { image: "" })} className="text-forest/60 hover:text-forest" aria-label="Remove image"><X className="h-3 w-3" /></button>
                            </span>
                          ) : (
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-1.5 text-[11px] font-semibold text-muted transition hover:border-moss hover:text-moss">
                              <ImagePlus className="h-3.5 w-3.5" />
                              {item.uploading ? "Uploading..." : "Add waste photo (optional)"}
                              <input type="file" accept="image/*" className="hidden" disabled={item.uploading} onChange={(e) => e.target.files?.[0] && uploadImage(item.categoryId, e.target.files[0])} />
                            </label>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Pickup information</h2>
                  <p className="mt-1 text-xs text-muted">Where and when should we collect your waste?</p>
                  <div className="mt-4 space-y-4">
                    <Field label="Pickup address" error={errors.address} required>
                      <Input placeholder="House, road, block..." value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Service area" error={errors.areaId} required>
                        <Select
                          value={pickup.areaId}
                          onChange={(e) => setPickup({ ...pickup, areaId: e.target.value })}
                        >
                          <option value="">Select an area</option>
                          {areas.map((area) => (
                            <option key={area._id} value={area._id}>{area.name} · {area.city}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="City" hint="from area">
                        <Input value={areas.find((a) => a._id === pickup.areaId)?.city || ""} disabled placeholder="Auto-filled" />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Preferred date" error={errors.date} required>
                        <Input type="date" min={today || undefined} value={pickup.date} onChange={(e) => setPickup({ ...pickup, date: e.target.value })} />
                      </Field>
                      <Field label="Time slot" error={errors.slot} required>
                        <Select value={pickup.slot} onChange={(e) => setPickup({ ...pickup, slot: e.target.value })}>
                          <option value="">Select a slot</option>
                          {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                        </Select>
                      </Field>
                    </div>
                    <Field label="Additional instructions" hint="optional">
                      <Textarea placeholder="Gate code, floor, landmark..." value={pickup.instructions} onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })} rows={3} />
                    </Field>
                    {!areas.length && <Alert variant="error">No active service areas are available. Please contact the administrator.</Alert>}
                  </div>
                </div>
              )}

              {/* Step 4 */}
              {step === 4 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Review your request</h2>
                  <p className="mt-1 text-xs text-muted">Check the details before submitting.</p>
                  {submitError && <Alert variant="error" className="mt-3">{submitError}</Alert>}

                  <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                    <div className="overflow-x-auto">
                    <table className="w-full min-w-[26rem] text-left text-[12.5px]">
                      <thead className="bg-cream text-[10px] uppercase tracking-wide text-muted">
                        <tr>
                          <th className="px-3.5 py-2.5 font-bold">Category</th>
                          <th className="px-3.5 py-2.5 text-right font-bold">Est. kg</th>
                          <th className="px-3.5 py-2.5 text-right font-bold">৳/kg</th>
                          <th className="px-3.5 py-2.5 text-right font-bold">Est. fee</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {items.map((item) => (
                          <tr key={item.categoryId}>
                            <td className="px-3.5 py-2.5 font-semibold text-ink">{item.name}</td>
                            <td className="px-3.5 py-2.5 text-right">{Number(item.estimatedWeight).toLocaleString()}</td>
                            <td className="px-3.5 py-2.5 text-right">{BDT(item.pricePerKg)}</td>
                            <td className="px-3.5 py-2.5 text-right font-semibold">{BDT(Number(item.estimatedWeight) * item.pricePerKg)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-cream font-bold">
                        <tr>
                          <td className="px-3.5 py-3" colSpan={3}>Estimated collection fee</td>
                          <td className="px-3.5 py-3 text-right text-forest">{BDT(totals.fee)}</td>
                        </tr>
                      </tfoot>
                    </table>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-cream p-4">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted"><MapPin className="h-3 w-3" /> Pickup</p>
                      <p className="mt-1.5 text-[13px] font-semibold text-ink">{pickup.address}</p>
                      <p className="text-xs text-muted">{areas.find((a) => a._id === pickup.areaId)?.name}, {areas.find((a) => a._id === pickup.areaId)?.city}</p>
                    </div>
                    <div className="rounded-2xl bg-cream p-4">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted"><CalendarDays className="h-3 w-3" /> Preferred schedule</p>
                      <p className="mt-1.5 text-[13px] font-semibold text-ink">{new Date(pickup.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</p>
                      <p className="flex items-center gap-1 text-xs text-muted"><Clock3 className="h-3 w-3" /> {pickup.slot}</p>
                    </div>
                  </div>

                  {pickup.instructions && <p className="mt-3 rounded-2xl bg-cream p-4 text-xs text-muted"><span className="font-bold text-ink">Instructions:</span> {pickup.instructions}</p>}

                  <p className="mt-4 flex items-start gap-2 rounded-2xl bg-lime-soft/50 p-3.5 text-[11.5px] leading-relaxed text-forest/80">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    The final fee is calculated from the actual weight recorded by the operator - it may differ from this estimate.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
                <button onClick={goBack} disabled={step === 1} className={cn("inline-flex h-10 items-center gap-1 rounded-full px-4 text-xs font-semibold transition", step === 1 ? "cursor-not-allowed text-stone-300" : "text-forest hover:bg-forest/5")}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                {step < 4 ? (
                  <Button onClick={goNext} size="sm" className="h-10">
                    Continue <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={submit} loading={submitting} size="sm" className="h-10">
                    Submit request <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Live summary */}
        <aside className="h-fit space-y-4 xl:sticky xl:top-24">
          <div className="rounded-3xl border border-line bg-white p-5">
            <h3 className="font-display text-base font-bold text-ink">Estimates</h3>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-cream px-4 py-3">
                <span className="flex items-center gap-2 text-xs font-semibold text-muted"><Scale className="h-4 w-4 text-moss" /> Total weight</span>
                <span className="font-display text-base font-bold text-ink">{kg(totals.weight)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-forest px-4 py-3 text-cream">
                <span className="text-xs font-semibold text-cream/70">Estimated fee</span>
                <span className="font-display text-lg font-bold text-lime">{BDT(totals.fee)}</span>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Selected ({items.length})</p>
              {items.length === 0 ? (
                <p className="mt-2 text-xs text-muted">Nothing selected yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {items.map((item) => (
                    <li key={item.categoryId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-ink">{item.name}</span>
                      <span className="shrink-0 text-muted">{item.estimatedWeight ? kg(Number(item.estimatedWeight)) : "—"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-lime-soft/40 p-5 text-[11.5px] leading-relaxed text-forest/75">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-forest"><Sparkles className="h-3.5 w-3.5" /> Good to know</p>
            Requests are reviewed by an administrator and assigned to an operator. You can cancel while the request is Requested, Approved or Scheduled.
          </div>
        </aside>
      </div>
    </div>
  );
}
