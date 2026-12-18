"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { dashboardPathFor } from "@/lib/api";
import { Button, Field, Input } from "@/components/ui";
import { AuthMessage, GoogleButton } from "@/components/auth-shared";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@ecocollect.com", password: "Admin@123" },
  { label: "Operator", email: "karim@ecocollect.com", password: "Operator@123" },
  { label: "Customer", email: "ayesha@example.com", password: "Customer@123" },
];

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) router.replace(dashboardPathFor(user.role));
  }, [user, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Password is required.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const loggedIn = await login(email.trim(), password);
      router.push(dashboardPathFor(loggedIn.role));
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Login failed. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Welcome back.</h1>
      <p className="mt-2 text-sm text-muted">Log in to manage pickups, payments and recycling reports.</p>

      <div className="mt-7 space-y-4">
        <GoogleButton onMessage={(text) => setMessage({ type: "info", text })} disabled={loading} />
        <AuthMessage message={message} />
      </div>

      <div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> or continue with email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email address" error={errors.email} required>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="pl-10" autoComplete="email" />
          </div>
        </Field>

        <Field label="Password" error={errors.password} required>
          <div className="relative">
            <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="pl-10 pr-11"
              autoComplete="current-password"
            />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Button type="submit" loading={loading} className="w-full">Login</Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        New to EcoCollect?{" "}
        <Link href="/register" className="font-semibold text-moss hover:underline">Create an account</Link>
      </p>

      <div className="mt-8 rounded-2xl border border-line bg-white/70 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss">Try a demo account</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.label}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setErrors({});
                setMessage(null);
              }}
              className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink transition hover:border-moss hover:text-moss"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">Click a role to fill its credentials, then press Login.</p>
      </div>
    </div>
  );
}
