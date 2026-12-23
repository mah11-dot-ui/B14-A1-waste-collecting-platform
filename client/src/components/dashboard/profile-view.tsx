"use client";

import { useState } from "react";
import { Camera, KeyRound, Mail, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api, resolveImage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { Alert, Button, Field, Input } from "@/components/ui";
import { Panel } from "@/components/dashboard/widgets";

/** Shared profile editor used by the customer, operator and admin workspaces. */
export function ProfileView({ areaLabel }: { areaLabel: string }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "", address: user?.address || "", city: user?.city || "" });
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!user) return null;
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  async function uploadAvatar(file: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setProfileMessage({ type: "error", text: "Image must be smaller than 5 MB." });
    const fd = new FormData();
    fd.append("image", file);
    setUploading(true);
    try {
      const data = await api<{ url: string }>("/api/upload", { method: "POST", body: fd, auth: true });
      setAvatar(data.url);
    } catch (err) {
      setProfileMessage({ type: "error", text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setProfileMessage(null);
    try {
      const data = await api<{ user: typeof user }>("/api/auth/profile", { method: "PUT", auth: true, body: { ...form, avatar } });
      setUser(data.user);
      setProfileMessage({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileMessage({ type: "error", text: err instanceof Error ? err.message : "Could not update profile." });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);
    if (passwords.next.length < 6) return setPasswordMessage({ type: "error", text: "New password must be at least 6 characters." });
    if (passwords.next !== passwords.confirm) return setPasswordMessage({ type: "error", text: "New passwords do not match." });
    setPasswordLoading(true);
    try {
      await api("/api/auth/password", { method: "PUT", auth: true, body: { currentPassword: passwords.current, newPassword: passwords.next } });
      setPasswordMessage({ type: "success", text: "Password updated successfully." });
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (err) {
      setPasswordMessage({ type: "error", text: err instanceof Error ? err.message : "Could not change password." });
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">{areaLabel}</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">My profile</h1>
        <p className="mt-1.5 text-[13px] text-muted">Keep your contact details accurate so operators can reach you.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Profile information" description="Email changes are not available in this version">
          <form onSubmit={saveProfile} className="space-y-4">
            {profileMessage && <Alert variant={profileMessage.type}>{profileMessage.text}</Alert>}

            <div className="flex items-center gap-4">
              <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-forest text-lg font-bold text-lime">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveImage(avatar)} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </span>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition hover:border-moss hover:text-moss">
                  <Camera className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Change photo"}
                  <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
                </label>
                <p className="mt-1 text-[10px] text-muted">JPG, PNG or WEBP · max 5 MB</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Email address" hint="read-only">
                <div className="relative"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input value={user.email} disabled className="pl-10" /></div>
              </Field>
              <Field label="Phone number"><div className="relative"><Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="pl-10" /></div></Field>
              <Field label="City"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Dhaka" /></Field>
            </div>
            <Field label="Address"><div className="relative"><MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="pl-10" placeholder="House, road, area" /></div></Field>

            <div className="flex justify-end border-t border-line pt-4">
              <Button type="submit" loading={saving} size="sm">Save changes</Button>
            </div>
          </form>
        </Panel>

        <div className="space-y-4">
          <Panel title="Account">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-soft text-forest"><UserRound className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-bold text-ink">{user.name}</p>
                <p className="text-[11px] text-muted">{user.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 text-[12px]">
              <div className="flex justify-between"><dt className="text-muted">Role</dt><dd className="rounded-full bg-forest px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-lime">{user.role}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Status</dt><dd className="flex items-center gap-1 font-semibold text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> {user.status}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Member since</dt><dd className="font-semibold text-ink">{formatDate(user.createdAt)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Change password" description="Use at least 6 characters">
            <form onSubmit={changePassword} className="space-y-3.5">
              {passwordMessage && <Alert variant={passwordMessage.type}>{passwordMessage.text}</Alert>}
              <Field label="Current password"><Input type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} placeholder="••••••••" autoComplete="current-password" /></Field>
              <Field label="New password"><Input type="password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} placeholder="••••••••" autoComplete="new-password" /></Field>
              <Field label="Confirm new password"><Input type="password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} placeholder="••••••••" autoComplete="new-password" /></Field>
              <Button type="submit" loading={passwordLoading} size="sm" variant="outline" className="w-full"><KeyRound className="h-3.5 w-3.5" /> Update password</Button>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}
