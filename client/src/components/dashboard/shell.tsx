"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, CheckCheck, ChevronDown, ExternalLink, LogOut, Mail, Menu, UserRound, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { AppNotification, Role } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { Logo, LogoMark } from "@/components/brand";
import { ChatWidget } from "@/components/site/chat-widget";
import { Spinner } from "@/components/ui";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_LABEL: Record<Role, string> = { CUSTOMER: "Customer", OPERATOR: "Operator", ADMIN: "Administrator" };

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <LogoMark className="h-12 w-12 animate-pulse" />
        <Spinner />
      </div>
    </div>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api<{ items: AppNotification[]; unread: number }>("/api/notifications?limit=8", { auth: true });
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      /* ignore in the bell */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function markAll() {
    await api("/api/notifications/read-all", { method: "PATCH", auth: true }).catch(() => {});
    setUnread(0);
    setItems((list) => list.map((n) => ({ ...n, read: true })));
  }

  async function openItem(n: AppNotification) {
    if (!n.read) {
      api(`/api/notifications/${n._id}/read`, { method: "PATCH", auth: true }).catch(() => {});
      setItems((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(u - 1, 0));
    }
    setOpen(false);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink/70 transition hover:border-forest/25 hover:text-forest"
        aria-label="Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-xl max-sm:fixed max-sm:inset-x-4 max-sm:top-[4.5rem] max-sm:mt-0 max-sm:w-auto">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold text-ink">Notifications</p>
            {unread > 0 && (
              <button onClick={markAll} className="flex items-center gap-1 text-[11px] font-semibold text-moss hover:text-forest">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && !items.length ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">Nothing here yet - notifications about your requests will appear here.</p>
            ) : (
              items.map((n) => (
                <Link
                  key={n._id}
                  href={n.link || "#"}
                  onClick={() => openItem(n)}
                  className={cn("flex gap-3 border-b border-line/60 px-4 py-3 transition last:border-0 hover:bg-cream/60", !n.read && "bg-lime-soft/25")}
                >
                  <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-line" : "bg-moss")} />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-ink">{n.title}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{n.message}</span>
                    <span className="mt-1 block text-[10px] font-medium uppercase tracking-wide text-stone-400">{timeAgo(n.createdAt)}</span>
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface DashboardShellProps {
  role: Role;
  nav: NavItem[];
  children: ReactNode;
  title?: string;
}

export function DashboardShell({ role, nav, children }: DashboardShellProps) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (user.role !== role) router.replace("/unauthorized");
  }, [loading, user, role, router]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (loading || !user || user.role !== role) return <FullScreenLoader />;

  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  const activeItem = [...nav].sort((a, b) => b.href.length - a.href.length).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[4.5rem] items-center justify-between px-5">
        <Logo href={`${pathname.startsWith("/admin") ? "/admin/dashboard" : pathname.startsWith("/operator") ? "/operator/dashboard" : "/dashboard"}`} onClick={() => setMobileOpen(false)} />
        <button className="rounded-full p-1.5 text-muted hover:bg-forest/5 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-4 mb-4 flex items-center gap-2 rounded-2xl border border-line bg-white/70 px-3.5 py-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-lime">{initials}</span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-ink">{user.name}</p>
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted">{ROLE_LABEL[role]}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Workspace</p>
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition",
                active ? "bg-forest text-cream shadow-sm" : "text-ink/65 hover:bg-forest/5 hover:text-forest"
              )}
            >
              <item.icon className={cn("h-4.5 w-4.5", active ? "text-lime" : "text-moss/70 group-hover:text-moss")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <div className="rounded-2xl bg-forest p-4 text-cream">
          <p className="font-display text-sm font-bold">Need a hand?</p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream/55">Our support team replies within a day.</p>
          <a href="mailto:support@ecocollect.com" className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-lime hover:underline">
            <Mail className="h-3.5 w-3.5" /> support@ecocollect.com
          </a>
        </div>
        <button
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3f1e8]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-cream lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-forest/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw] bg-cream shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-line bg-cream/85 backdrop-blur-xl">
          <div className="flex h-[4.5rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-forest lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{ROLE_LABEL[role]} workspace</p>
                <h1 className="truncate font-display text-lg font-bold leading-tight text-ink">{activeItem?.label || "Overview"}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href="/" className="hidden h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-ink/70 transition hover:border-forest/25 hover:text-forest sm:flex">
                Browse site <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <NotificationBell />
              <div className="relative" ref={profileRef}>
                <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2 transition hover:border-forest/25">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-lime">{initials}</span>
                  <span className="hidden max-w-[7rem] truncate text-xs font-semibold text-ink sm:block">{user.name}</span>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition", profileOpen && "rotate-180")} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-muted">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-line" />
                    <Link
                      href={role === "CUSTOMER" ? "/dashboard/profile" : role === "ADMIN" ? "/admin/profile" : "/operator/profile"}
                      onClick={() => setProfileOpen(false)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-ink transition hover:bg-forest/5"
                    >
                      <UserRound className="h-3.5 w-3.5 text-moss" /> Profile
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 pb-24 pt-6 sm:px-6 sm:py-6 lg:px-8 lg:py-8">{children}</main>
      </div>

      {!mobileOpen && <ChatWidget />}
    </div>
  );
}
