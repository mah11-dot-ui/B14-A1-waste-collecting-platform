"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { dashboardPathFor } from "@/lib/api";

export default function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="relative w-full max-w-lg text-center">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-lime/30 blur-3xl" />
        <p className="relative font-display text-[7rem] font-bold leading-none text-forest/10 sm:text-[9rem]">403</p>
        <div className="-mt-14 flex justify-center sm:-mt-20">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest text-lime shadow-xl"><ShieldAlert className="h-7 w-7" /></span>
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">Access denied.</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          {user
            ? `You are signed in as a ${user.role.toLowerCase()} - this area belongs to a different role. Head back to your own dashboard.`
            : "You need to be signed in to open this page."}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          {user ? (
            <>
              <Link href={dashboardPathFor(user.role)} className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
                <ArrowLeft className="h-4 w-4" /> My dashboard
              </Link>
              <button
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
                className="inline-flex h-11 items-center rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:bg-forest/5"
              >
                Switch account
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream transition hover:bg-moss">
                <LockKeyhole className="h-4 w-4" /> Login
              </Link>
              <Link href="/" className="inline-flex h-11 items-center rounded-full border border-forest/25 px-6 text-sm font-semibold text-forest transition hover:bg-forest/5">
                Back to home
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
