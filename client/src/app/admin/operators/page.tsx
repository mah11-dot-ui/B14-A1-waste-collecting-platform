"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Eye, Mail, Pencil, Phone, Plus, Search, Trash2, Truck, UserCheck, UserX } from "lucide-react";
import { api, resolveImage } from "@/lib/api";
import type { RequestStatus, User } from "@/lib/types";
import { BDT, formatDate, kg } from "@/lib/utils";
import { Alert, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Select, Skeleton, StatusBadge } from "@/components/ui";

interface OperatorWithStats extends User {
  stats: { total: number; completed: number; active: number; collectedWeight: number };
}

interface OperatorAssignedRequest {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: string;
  estimatedTotalWeight: number;
  actualTotalWeight: number;
  estimatedFee: number;
  finalFee?: number | null;
  createdAt: string;
  customer?: { name: string };
}

interface OperatorDetail {
  operator: User;
  requests: OperatorAssignedRequest[];
}

const EMPTY_CREATE = { name: "", email: "", phone: "", password: "" };

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState<OperatorWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OperatorWithStats | null>(null);
  const [form, setForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm] = useState({ name: "", phone: "", status: "ACTIVE", password: "", avatar: "" });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OperatorWithStats | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewing, setViewing] = useState<OperatorWithStats | null>(null);
  const [viewData, setViewData] = useState<OperatorDetail | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  async function load() {
    try {
      const data = await api<{ items: OperatorWithStats[] }>("/api/operators", { auth: true });
      setOperators(data.items);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load operators." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_CREATE);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(operator: OperatorWithStats) {
    setEditing(operator);
    setEditForm({ name: operator.name, phone: operator.phone, status: operator.status, password: "", avatar: operator.avatar || "" });
    setFormError("");
    setModalOpen(true);
  }

  async function openView(operator: OperatorWithStats) {
    setViewing(operator);
    setViewData(null);
    setViewLoading(true);
    try {
      const data = await api<OperatorDetail>(`/api/operators/${operator.id}`, { auth: true });
      setViewData(data);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not load operator details." });
      setViewing(null);
    } finally {
      setViewLoading(false);
    }
  }

  async function uploadOperatorAvatar(file: File) {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    setUploadingAvatar(true);
    try {
      const data = await api<{ url: string }>("/api/upload", { method: "POST", body: fd, auth: true });
      setEditForm((f) => ({ ...f, avatar: data.url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      if (editing) {
        const body: Record<string, string> = { name: editForm.name, phone: editForm.phone, status: editForm.status, avatar: editForm.avatar };
        if (editForm.password) body.password = editForm.password;
        await api(`/api/operators/${editing._id}`, { method: "PUT", auth: true, body });
        setMessage({ type: "success", text: "Operator updated." });
      } else {
        if (!form.name || !form.email || !form.phone || !form.password) throw new Error("All fields are required.");
        await api("/api/operators", { method: "POST", auth: true, body: form });
        setMessage({ type: "success", text: "Operator account created." });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the operator.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await api<{ message: string }>(`/api/operators/${deleteTarget._id}`, { method: "DELETE", auth: true });
      setMessage({ type: result.message.includes("deactivated") ? "error" : "success", text: result.message });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not delete the operator." });
    } finally {
      setDeleting(false);
    }
  }

  const filtered = operators.filter((o) => `${o.name} ${o.email} ${o.phone}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Admin workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Operators</h1>
          <p className="mt-1.5 text-[13px] text-muted">Only admins can create operator accounts. They handle pickups and recycling.</p>
        </div>
        <Button size="sm" onClick={openCreate} className="h-10"><Plus className="h-4 w-4" /> Add operator</Button>
      </div>

      {message && <Alert variant={message.type} className="mb-4">{message.text}</Alert>}

      <div className="rounded-3xl border border-line bg-white p-4">
        <div className="relative mb-4 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search operators..." className="h-10 pl-10" />
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Truck className="h-5 w-5" />} title="No operators yet" description="Create an operator account so requests can be assigned." action={<Button size="sm" onClick={openCreate}>Add operator</Button>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((operator) => (
              <div key={operator.id} className="rounded-2xl border border-line p-4 transition hover:border-moss/40 hover:shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-forest text-xs font-bold text-lime">
                      {operator.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={resolveImage(operator.avatar)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        operator.name.split(" ").map((p) => p[0]).slice(0, 2).join("")
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-ink">{operator.name}</p>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${operator.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>
                        {operator.status === "ACTIVE" ? <UserCheck className="h-2.5 w-2.5" /> : <UserX className="h-2.5 w-2.5" />}
                        {operator.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openView(operator)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-moss hover:border-moss hover:bg-lime-soft" aria-label="View operator details"><Eye className="h-3 w-3" /></button>
                    <button onClick={() => openEdit(operator)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-moss hover:border-moss hover:bg-lime-soft" aria-label="Edit operator"><Pencil className="h-3 w-3" /></button>
                    <button onClick={() => setDeleteTarget(operator)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-rose-500 hover:border-rose-300 hover:bg-rose-50" aria-label="Delete operator"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-[10.5px] text-muted">
                  <p className="flex items-center gap-1.5 truncate"><Mail className="h-3 w-3 shrink-0" /> {operator.email}</p>
                  <p className="flex items-center gap-1.5"><Phone className="h-3 w-3 shrink-0" /> {operator.phone || "No phone"}</p>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-line pt-2.5 text-center">
                  <div className="min-w-0"><p className="break-words font-display text-sm font-bold text-ink">{operator.stats.total}</p><p className="text-[9px] uppercase tracking-wide text-muted">Assigned</p></div>
                  <div className="min-w-0"><p className="break-words font-display text-sm font-bold text-moss">{operator.stats.completed}</p><p className="text-[9px] uppercase tracking-wide text-muted">Completed</p></div>
                  <div className="min-w-0"><p className="break-words font-display text-sm font-bold text-clay">{kg(operator.stats.collectedWeight)}</p><p className="text-[9px] uppercase tracking-wide text-muted">Collected</p></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Create operator account"}
        description={editing ? "Update details, reset the password or deactivate the account." : "Operators can only be created by administrators."}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button size="sm" onClick={save} loading={saving}>{editing ? "Save changes" : "Create operator"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}
          {editing ? (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-forest text-sm font-bold text-lime">
                  {editForm.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveImage(editForm.avatar)} alt="Operator avatar" className="h-full w-full object-cover" />
                  ) : (
                    editForm.name.split(" ").map((p) => p[0]).slice(0, 2).join("")
                  )}
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition hover:border-moss hover:text-moss">
                  <Camera className="h-3.5 w-3.5" /> {uploadingAvatar ? "Uploading..." : "Change photo"}
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar} onChange={(e) => e.target.files?.[0] && uploadOperatorAvatar(e.target.files[0])} />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></Field>
                <Field label="Phone"><Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Account status">
                  <Select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </Select>
                </Field>
                <Field label="Reset password" hint="optional"><Input type="password" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave empty to keep" /></Field>
              </div>
              <p className="rounded-xl bg-cream px-3.5 py-2.5 text-[11px] text-muted">Email: <span className="font-semibold text-ink">{editing.email}</span> (cannot be changed)</p>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Karim Rahman" /></Field>
                <Field label="Phone number" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+880 17..." /></Field>
              </div>
              <Field label="Email address" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="operator@ecocollect.com" /></Field>
              <Field label="Temporary password" hint="min 6 characters" required><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Share it securely with the operator" /></Field>
            </>
          )}
        </form>
      </Modal>

      {/* Operator details */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.name} · details` : "Operator details"}
        description="Assigned collection requests and statistics"
        size="lg"
      >
        {viewLoading || !viewData ? (
          <div className="space-y-2.5">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-forest text-xs font-bold text-lime">
                  {viewData.operator.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveImage(viewData.operator.avatar)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    viewData.operator.name.split(" ").map((p) => p[0]).slice(0, 2).join("")
                  )}
                </span>
                <div className="min-w-0 text-[12px]">
                  <p className="font-bold text-ink">{viewData.operator.name}</p>
                  <p className="text-muted">{viewData.operator.email}</p>
                  <p className="text-muted">{viewData.operator.phone || "No phone"}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="min-w-0"><p className="break-words font-display text-base font-bold text-ink">{viewing?.stats.total}</p><p className="text-[9px] uppercase tracking-wide text-muted">Assigned</p></div>
                <div className="min-w-0"><p className="break-words font-display text-base font-bold text-moss">{viewing?.stats.completed}</p><p className="text-[9px] uppercase tracking-wide text-muted">Completed</p></div>
                <div className="min-w-0"><p className="break-words font-display text-base font-bold text-clay">{kg(viewing?.stats.collectedWeight)}</p><p className="text-[9px] uppercase tracking-wide text-muted">Collected</p></div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Recent assigned requests</p>
              {viewData.requests.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">No requests assigned to this operator yet.</p>
              ) : (
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {viewData.requests.map((request) => (
                    <li key={request._id}>
                      <Link href={`/admin/requests/${request._id}`} onClick={() => setViewing(null)} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition hover:bg-cream/60">
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-ink">{request.requestNumber}</p>
                          <p className="text-[10.5px] text-muted">{request.customer?.name || "Customer"} · {formatDate(request.createdAt)} · {kg(request.actualTotalWeight || request.estimatedTotalWeight)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-ink">{BDT(request.finalFee ?? request.estimatedFee)}</span>
                          <StatusBadge status={request.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name || "operator"}?`}
        description="Unused accounts are deleted. Operators with existing collection records are deactivated instead."
        confirmLabel="Delete operator"
      />
    </div>
  );
}
