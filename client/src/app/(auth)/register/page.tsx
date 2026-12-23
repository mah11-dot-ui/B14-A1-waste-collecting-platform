"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { dashboardPathFor } from "@/lib/api";
import { Button, Field, Input } from "@/components/ui";
import { AuthMessage, GoogleButton } from "@/components/auth-shared";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) router.replace(dashboardPathFor(user.role));
  }, [user, router]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = "Full name is required.";
    if (!form.email.trim()) nextErrors.email = "Email is required.";
    else if (!EMAIL_RE.test(form.email)) nextErrors.email = "Enter a valid email address.";
    if (!form.phone.trim()) nextErrors.phone = "Phone number is required.";
    if (!form.password) nextErrors.password = "Password is required.";
    else if (form.password.length < 6) nextErrors.password = "Use at least 6 characters.";
    if (form.confirm !== form.password) nextErrors.confirm = "Passwords do not match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const created = await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      router.push(dashboardPathFor(created.role));
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Registration failed. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Join EcoCollect.</h1>
      <p className="mt-2 text-sm text-muted">Create a customer account - it takes less than a minute.</p>

      <div className="mt-7 space-y-4">
        <GoogleButton onMessage={(text) => setMessage({ type: "info", text })} disabled={loading} />
        <AuthMessage message={message} />
      </div>

      <div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> or register with email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.name} required>
          <div className="relative">
            <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={form.name} onChange={set("name")} placeholder="e.g. Ayesha Khan" className="pl-10" autoComplete="name" />
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email address" error={errors.email} required>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" className="pl-10" autoComplete="email" />
            </div>
          </Field>
          <Field label="Phone number" error={errors.phone} required>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input value={form.phone} onChange={set("phone")} placeholder="+880 17..." className="pl-10" autoComplete="tel" />
            </div>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password} hint="min 6 characters" required>
            <div className="relative">
              <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input type={show ? "text" : "password"} value={form.password} onChange={set("password")} placeholder="Create password" className="pl-10 pr-10" autoComplete="new-password" />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <Field label="Confirm password" error={errors.confirm} required>
            <div className="relative">
              <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input type={show ? "text" : "password"} value={form.confirm} onChange={set("confirm")} placeholder="Repeat password" className="pl-10" autoComplete="new-password" />
            </div>
          </Field>
        </div>

        <p className="rounded-xl bg-lime-soft/60 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-forest/80">
          Public registration creates a <strong>customer</strong> account. Operator accounts are created by the administrator.
        </p>

        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-moss hover:underline">Login</Link>
      </p>
    </div>
  );
}
