"use client";

import { useEffect, useState } from "react";
import { MapPin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Area } from "@/lib/types";
import { Alert, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Skeleton, Textarea } from "@/components/ui";

const EMPTY = { name: "", city: "", description: "", active: true };

export default function AdminAreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Area | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Area | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    try {
      const data = await api<{ items: Area[] }>("/api/areas");
      setAreas(data.items);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load service areas." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(area: Area) {
    setEditing(area);
    setForm({ name: area.name, city: area.city, description: area.description, active: area.active });
    setFormError("");
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.city.trim()) return setFormError("Area name and city are required.");
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        await api(`/api/areas/${editing._id}`, { method: "PUT", auth: true, body: form });
        setMessage({ type: "success", text: "Service area updated." });
      } else {
        await api("/api/areas", { method: "POST", auth: true, body: form });
        setMessage({ type: "success", text: "Service area created." });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the area.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(area: Area) {
    try {
      await api(`/api/areas/${area._id}`, { method: "PUT", auth: true, body: { active: !area.active } });
      setAreas((list) => list.map((a) => (a._id === area._id ? { ...a, active: !a.active } : a)));
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not update the area." });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await api<{ message: string }>(`/api/areas/${deleteTarget._id}`, { method: "DELETE", auth: true });
      setMessage({ type: result.message.includes("deactivated") ? "error" : "success", text: result.message });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not delete the area." });
    } finally {
      setDeleting(false);
    }
  }

  const filtered = areas.filter((a) => `${a.name} ${a.city}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Admin workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Service areas</h1>
          <p className="mt-1.5 text-[13px] text-muted">Customers can only request pickups inside active areas.</p>
        </div>
        <Button size="sm" onClick={openCreate} className="h-10"><Plus className="h-4 w-4" /> Add area</Button>
      </div>

      {message && <Alert variant={message.type} className="mb-4">{message.text}</Alert>}

      <div className="rounded-3xl border border-line bg-white">
        <div className="border-b border-line p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search area or city..." className="h-10 pl-10" />
          </div>
        </div>
        <div className="p-4">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={<MapPin className="h-5 w-5" />} title="No service areas" description="Add the first area so customers can request pickups." action={<Button size="sm" onClick={openCreate}>Add area</Button>} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((area) => (
                <div key={area._id} className="group rounded-2xl border border-line p-4 transition hover:border-moss/40 hover:shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-soft text-forest"><MapPin className="h-4 w-4" /></span>
                      <div>
                        <p className="text-[13px] font-bold text-ink">{area.name}</p>
                        <p className="text-[10.5px] font-medium text-muted">{area.city}</p>
                      </div>
                    </div>
                    <button onClick={() => toggleActive(area)} className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ring-1 ring-inset ${area.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-stone-100 text-stone-500 ring-stone-200"}`}>
                      {area.active ? "Active" : "Inactive"}
                    </button>
                  </div>
                  <p className="mt-2.5 line-clamp-2 min-h-8 text-[11px] leading-relaxed text-muted">{area.description || "No description."}</p>
                  <div className="mt-3 flex justify-end gap-1.5 border-t border-line pt-2.5">
                    <button onClick={() => openEdit(area)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-moss hover:border-moss hover:bg-lime-soft" aria-label="Edit area"><Pencil className="h-3 w-3" /></button>
                    <button onClick={() => setDeleteTarget(area)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-rose-500 hover:border-rose-300 hover:bg-rose-50" aria-label="Delete area"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add service area"}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button size="sm" onClick={save} loading={saving}>{editing ? "Save changes" : "Create area"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Area name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Dhanmondi" /></Field>
            <Field label="City / district" required><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Dhaka" /></Field>
          </div>
          <Field label="Short description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Coverage notes for this area..." /></Field>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-cream px-3.5 py-2.5">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[#0f3d2e]" />
            <span className="text-[12px] font-semibold text-ink">Active - customers can select this area</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name || "area"}?`}
        description="Unused areas are deleted. Areas linked to collection requests are deactivated instead."
        confirmLabel="Delete area"
      />
    </div>
  );
}
