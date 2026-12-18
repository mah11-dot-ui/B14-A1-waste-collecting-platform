"use client";

import { useEffect, useState } from "react";
import { Camera, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import type { Category } from "@/lib/types";
import { BDT, categoryEmoji } from "@/lib/utils";
import { Alert, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Skeleton, Textarea } from "@/components/ui";

const EMPTY_FORM = { name: "", description: "", image: "", pricePerKg: "", examples: "", active: true };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    try {
      const data = await api<{ items: Category[] }>("/api/categories");
      setCategories(data.items);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load categories." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description,
      image: category.image,
      pricePerKg: String(category.pricePerKg),
      examples: (category.examples || []).join(", "),
      active: category.active,
    });
    setFormError("");
    setModalOpen(true);
  }

  async function uploadImage(file: File) {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    setUploading(true);
    try {
      const data = await api<{ url: string }>("/api/upload", { method: "POST", body: fd, auth: true });
      setForm((f) => ({ ...f, image: data.url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim() || !form.description.trim() || !form.pricePerKg) {
      return setFormError("Name, description and price per kg are required.");
    }
    if (!form.image) return setFormError("Please upload a category image.");

    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        description: form.description,
        image: form.image,
        pricePerKg: Number(form.pricePerKg),
        examples: form.examples.split(",").map((s) => s.trim()).filter(Boolean),
        active: form.active,
      };
      if (editing) {
        await api(`/api/categories/${editing._id}`, { method: "PUT", auth: true, body });
        setMessage({ type: "success", text: "Waste category updated." });
      } else {
        await api("/api/categories", { method: "POST", auth: true, body });
        setMessage({ type: "success", text: "Waste category created." });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(category: Category) {
    try {
      await api(`/api/categories/${category._id}`, { method: "PUT", auth: true, body: { active: !category.active } });
      setCategories((list) => list.map((c) => (c._id === category._id ? { ...c, active: !c.active } : c)));
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not update status." });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await api<{ message: string }>(`/api/categories/${deleteTarget._id}`, { method: "DELETE", auth: true });
      setMessage({ type: result.message.includes("deactivated") ? "error" : "success", text: result.message });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not delete the category." });
    } finally {
      setDeleting(false);
    }
  }

  const filtered = categories.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Admin workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Waste categories</h1>
          <p className="mt-1.5 text-[13px] text-muted">These drive the public site, services and customer requests.</p>
        </div>
        <Button size="sm" onClick={openCreate} className="h-10"><Plus className="h-4 w-4" /> Add category</Button>
      </div>

      {message && <Alert variant={message.type} className="mb-4">{message.text}</Alert>}

      <div className="rounded-3xl border border-line bg-white">
        <div className="border-b border-line p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className="h-10 pl-10" />
          </div>
        </div>
        <div className="p-4">
          {loading ? (
            <div className="space-y-2.5">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={<Plus className="h-5 w-5" />} title="No categories" description="Create your first waste category to start accepting requests." action={<Button size="sm" onClick={openCreate}>Add category</Button>} />
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map((category) => (
                <li key={category._id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sand text-xl">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveImage(category.image)} alt="" className="h-full w-full object-cover" />
                    ) : categoryEmoji(category.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-bold text-ink">{category.name}</p>
                      <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-bold text-forest">{BDT(category.pricePerKg)}/kg</span>
                      <button
                        onClick={() => toggleActive(category)}
                        className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ring-1 ring-inset transition ${category.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100" : "bg-stone-100 text-stone-500 ring-stone-200 hover:bg-stone-200"}`}
                        title="Toggle active status"
                      >
                        {category.active ? "Active" : "Inactive"}
                      </button>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{category.description}</p>
                    <p className="text-[10px] text-muted">{category.examples?.length || 0} accepted examples</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => openEdit(category)} className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-moss transition hover:border-moss hover:bg-lime-soft" aria-label="Edit category"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setDeleteTarget(category)} className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-rose-500 transition hover:border-rose-300 hover:bg-rose-50" aria-label="Delete category"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add waste category"}
        description={editing ? "Update pricing, image or visibility." : "New categories appear on the public site immediately when active."}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button size="sm" onClick={save} loading={saving}>{editing ? "Save changes" : "Create category"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Plastic" /></Field>
            <Field label="Price per kg (৳)" required><Input type="number" min="0" step="0.5" value={form.pricePerKg} onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })} placeholder="e.g. 22" /></Field>
          </div>
          <Field label="Description" required><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What this category includes and how it is processed..." /></Field>
          <Field label="Accepted examples" hint="comma separated"><Input value={form.examples} onChange={(e) => setForm({ ...form, examples: e.target.value })} placeholder="PET bottles, milk jugs, containers" /></Field>

          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-ink">Category image <span className="text-clay">*</span></p>
            <div className="flex items-center gap-3">
              <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-sand text-2xl">
                {form.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveImage(form.image)} alt="Category preview" className="h-full w-full object-cover" />
                ) : (
                  categoryEmoji(form.name || "recycle")
                )}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition hover:border-moss hover:text-moss">
                  <Camera className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Upload image"}
                  <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} />
                </label>
                {form.image && <button type="button" onClick={() => setForm({ ...form, image: "" })} className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:text-rose-700"><X className="h-3 w-3" /> Remove</button>}
              </div>
            </div>
            <p className="mt-1 text-[10px] text-muted">JPG, PNG or WEBP · max 5 MB</p>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-cream px-3.5 py-2.5">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[#0f3d2e]" />
            <span className="text-[12px] font-semibold text-ink">Active - show on the website and allow new requests</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name || "category"}?`}
        description="Unused categories are deleted. Categories already used in collection requests are deactivated instead."
        confirmLabel="Delete category"
      />
    </div>
  );
}
