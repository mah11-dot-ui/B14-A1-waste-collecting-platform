"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, Banknote, Building2, CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { BDT, formatDate } from "@/lib/utils";
import { Alert, Skeleton } from "@/components/ui";
import { Logo } from "@/components/brand";

interface SessionData {
  payment: { transactionId: string; amount: number; status: string; method: string; provider?: string; gatewayUrl?: string; createdAt: string };
  request: { _id: string; requestNumber: string; finalFee: number; status: string } | null;
  customer: { name: string } | null;
}

const METHODS = [
  { id: "Card", label: "Card", icon: CreditCard },
  { id: "bKash", label: "bKash", icon: Smartphone },
  { id: "Nagad", label: "Nagad", icon: Smartphone },
  { id: "Bank Transfer", label: "Bank", icon: Building2 },
];

function CheckoutContent() {
  const params = useParams<{ transactionId: string }>();
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("Card");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<"PAID" | "CANCELLED" | "FAILED" | null>(null);

  useEffect(() => {
    api<SessionData>(`/api/payments/session/${params.transactionId}`)
      .then((data) => {
        setSession(data);
        if (data.payment.status === "PAID") setOutcome("PAID");
        else if (data.payment.status === "FAILED") setOutcome("FAILED");
        else if (data.payment.status === "CANCELLED") setOutcome("CANCELLED");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Payment session not found."))
      .finally(() => setLoading(false));
  }, [params.transactionId]);

  async function act(action: "pay" | "cancel" | "fail") {
    setBusy(true);
    setError("");
    try {
      await api(`/api/payments/verify/${params.transactionId}`, {
        method: "POST",
        body: { action, method },
      });
      setOutcome(action === "pay" ? "PAID" : action === "cancel" ? "CANCELLED" : "FAILED");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not be processed.");
    } finally {
      setBusy(false);
    }
  }

  const isSsl = session?.payment.provider === "SSLCOMMERZ";

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f1e8]">
      <header className="border-b border-line bg-cream">
        <div className="container-x flex h-[4.5rem] items-center justify-between">
          <Logo />
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted"><Lock className="h-3.5 w-3.5 text-moss" /> Secure checkout</span>
        </div>
      </header>

      <main className="container-x flex flex-1 items-start justify-center py-10">
        <div className="w-full max-w-xl">
          <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to my requests
          </Link>

          {loading ? (
            <div className="mt-4 space-y-3 rounded-3xl border border-line bg-white p-6"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-20" /><Skeleton className="h-40" /></div>
          ) : !session ? (
            <div className="mt-4 rounded-3xl border border-line bg-white p-10 text-center">
              <XCircle className="mx-auto h-10 w-10 text-rose-400" />
              <p className="mt-3 font-display text-lg font-bold">Payment session not found</p>
              <p className="mt-1 text-sm text-muted">{error}</p>
              <Link href="/dashboard/requests" className="mt-4 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream">Go to my requests</Link>
            </div>
          ) : outcome ? (
            <div className="mt-4 rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
              {outcome === "PAID" ? (
                <>
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime text-forest"><CheckCircle2 className="h-8 w-8" /></div>
                  <h1 className="mt-4 font-display text-2xl font-bold text-ink">Payment successful</h1>
                  <p className="mt-1.5 text-sm text-muted">Your payment of <span className="font-bold text-ink">{BDT(session.payment.amount)}</span> has been verified by the server.</p>
                  <p className="mt-1 text-[11px] text-muted">Transaction: {session.payment.transactionId}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    {session.request && <Link href={`/dashboard/requests/${session.request._id}`} className="inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">View request</Link>}
                    <Link href="/dashboard/payments" className="inline-flex h-10 items-center rounded-full border border-forest/25 px-5 text-xs font-semibold text-forest hover:bg-forest/5">Payment history</Link>
                  </div>
                </>
              ) : (
                <>
                  <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${outcome === "CANCELLED" ? "bg-stone-100 text-stone-500" : "bg-rose-100 text-rose-500"}`}><XCircle className="h-8 w-8" /></div>
                  <h1 className="mt-4 font-display text-2xl font-bold text-ink">{outcome === "CANCELLED" ? "Payment cancelled" : "Payment failed"}</h1>
                  <p className="mt-1.5 text-sm text-muted">No money was taken and your request was not marked paid. You can retry any time.</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    {isSsl && session.request ? (
                      <Link href={`/dashboard/requests/${session.request._id}`} className="inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">Try again</Link>
                    ) : (
                      <button onClick={() => setOutcome(null)} className="inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">Try again</button>
                    )}
                    <Link href="/dashboard/requests" className="inline-flex h-10 items-center rounded-full border border-forest/25 px-5 text-xs font-semibold text-forest hover:bg-forest/5">Back to requests</Link>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-white">
              <div className="border-b border-line bg-cream/60 px-6 py-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Amount due</p>
                <p className="mt-1 font-display text-3xl font-bold text-ink">{BDT(session.payment.amount)}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {session.request?.requestNumber} · {session.customer?.name} · {formatDate(session.payment.createdAt, true)}
                </p>
              </div>

              <div className="px-6 py-5">
                {error && <Alert variant="error" className="mb-4">{error}</Alert>}

                {isSsl ? (
                  <div className="rounded-2xl border border-dashed border-moss/40 bg-lime-soft/30 p-4 text-[11px] leading-relaxed text-forest">
                    <p className="flex items-center gap-1.5 font-bold"><ShieldCheck className="h-3.5 w-3.5" /> SSLCommerz secure checkout</p>
                    <p className="mt-1">You will complete this payment on SSLCommerz (cards, bKash, Nagad, bank and more). The request is marked paid only after the server verifies SSLCommerz&apos;s response.</p>
                    {session.payment.gatewayUrl ? (
                      <a href={session.payment.gatewayUrl} className="mt-3 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">Continue to SSLCommerz</a>
                    ) : (
                      <Link href="/dashboard/requests" className="mt-3 inline-flex h-10 items-center rounded-full bg-forest px-5 text-xs font-semibold text-cream hover:bg-moss">Back to my requests</Link>
                    )}
                  </div>
                ) : (
                  <>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Choose payment method</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {METHODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-[11px] font-semibold transition ${method === m.id ? "border-moss bg-lime-soft/50 text-forest ring-2 ring-moss/20" : "border-line text-ink/60 hover:border-moss/40"}`}
                    >
                      <m.icon className="h-4.5 w-4.5" /> {m.label}
                    </button>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-4 text-[11px] leading-relaxed text-amber-800">
                  <p className="flex items-center gap-1.5 font-bold"><ShieldCheck className="h-3.5 w-3.5" /> Demo payment gateway</p>
                  <p className="mt-1">No real money is charged. The server verifies every response with a signed session - exactly like a live SSLCommerz / Stripe callback - before marking a request as paid.</p>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  <button onClick={() => act("pay")} disabled={busy} className="flex h-12 items-center justify-center gap-2 rounded-full bg-forest text-sm font-bold text-cream transition hover:bg-moss disabled:opacity-50">
                    <Banknote className="h-4 w-4" /> {busy ? "Processing..." : `Pay ${BDT(session.payment.amount)}`}
                  </button>
                  <div className="flex gap-2">
                    <button onClick={() => act("cancel")} disabled={busy} className="h-10 flex-1 rounded-full border border-line text-xs font-semibold text-ink/70 transition hover:bg-stone-50 disabled:opacity-50">Cancel payment</button>
                    <button onClick={() => act("fail")} disabled={busy} className="h-10 flex-1 rounded-full border border-rose-200 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50">Simulate failure</button>
                  </div>
                </div>
                  </>
                )}

                <div className="mt-5 flex items-center justify-center gap-4 border-t border-line pt-4 text-[10px] font-medium text-muted">
                  <span className="flex items-center gap-1"><Lock className="h-3 w-3" /> Server-verified</span>
                  <span className="flex items-center gap-1"><BadgeCheck className="h-3 w-3" /> Duplicate protected</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f3f1e8]">
          <div className="h-10 w-10 animate-pulse rounded-2xl bg-forest" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
