"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { buttonClasses } from "@/components/ui";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/about", label: "About Us", icon: HeartHandshake },
  { href: "/services", label: "Services", icon: Truck },
  { href: "/waste-categories", label: "Categories", icon: LayoutGrid },
];

const initials = (name?: string) =>
  (name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function Navbar() {
  const { user, loading, logout, dashboardPath } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  const profileHref = user?.role === "CUSTOMER" ? "/dashboard/profile" : user?.role === "ADMIN" ? "/admin/profile" : "/operator/profile";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdown(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Mobile drawer: close on Escape and prevent the page behind it from scrolling.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // The panel is hidden at the desktop breakpoint - close it when the
    // viewport grows so the page does not stay scroll-locked.
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", onBreakpoint);

    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onBreakpoint);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const closeAndLogout = () => {
    setOpen(false);
    setDropdown(false);
    logout();
    router.push("/");
  };

  return (
    <header
      className={cn(
        "sticky top-0 border-b transition-all duration-300",
        // While the drawer is open it must sit above the floating chat button.
        open ? "z-[90]" : "z-50",
        scrolled || open ? "border-line bg-cream/90 shadow-[0_10px_30px_-22px_rgba(15,61,46,0.4)] backdrop-blur-xl" : "border-transparent bg-cream/60 backdrop-blur-md"
      )}
    >
      <nav className="container-x flex h-[4.5rem] items-center justify-between gap-3 sm:gap-4">
        <Logo onClick={() => setOpen(false)} />

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    active ? "bg-forest text-cream shadow-sm" : "text-ink/70 hover:bg-forest/5 hover:text-forest"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Desktop account controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {loading ? (
            <div className="h-10 w-40 animate-pulse rounded-full bg-forest/10" />
          ) : user ? (
            <>
              <Link href={dashboardPath} className={buttonClasses("primary", "sm", "gap-1.5")}>
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdown((v) => !v)}
                  className="flex items-center gap-2 rounded-full border border-line bg-white/70 py-1 pl-1 pr-2.5 transition hover:border-forest/25"
                  aria-expanded={dropdown}
                  aria-haspopup="menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-xs font-bold text-lime">
                    {initials(user.name)}
                  </span>
                  <span className="max-w-[7.5rem] truncate text-left text-xs font-semibold leading-tight text-ink">
                    {user.name}
                    <span className="block text-[10px] font-medium capitalize text-muted">{user.role.toLowerCase()}</span>
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition", dropdown && "rotate-180")} />
                </button>

                {dropdown && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-line" />
                    <Link href={dashboardPath} onClick={() => setDropdown(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-forest/5" role="menuitem">
                      <LayoutDashboard className="h-4 w-4 text-moss" /> Dashboard
                    </Link>
                    <Link href={profileHref} onClick={() => setDropdown(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-forest/5" role="menuitem">
                      <UserRound className="h-4 w-4 text-moss" /> Profile
                    </Link>
                    <button onClick={closeAndLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50" role="menuitem">
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses("ghost", "sm")}>
                Login
              </Link>
              <Link href="/register" className={buttonClasses("primary", "sm")}>
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 lg:hidden">
          {!loading && user && (
            <Link
              href={dashboardPath}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/70 text-forest transition hover:border-forest/25"
              aria-label="Go to dashboard"
            >
              <LayoutDashboard className="h-4.5 w-4.5" />
            </Link>
          )}
          <button
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full border transition",
              open ? "border-forest bg-forest text-cream" : "border-line bg-white/60 text-forest hover:border-forest/25"
            )}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile panel */}
      {open && (
        <div className="lg:hidden">
          <div className="fixed inset-x-0 bottom-0 top-[4.5rem] z-40 bg-forest/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-hidden />
          <div id="site-mobile-nav" className="relative z-50 border-t border-line bg-cream/95 backdrop-blur-xl">
            <div className="container-x max-h-[calc(100dvh-4.5rem)] overflow-y-auto pb-6 pt-3">
              <ul className="flex flex-col gap-1">
                {links.map((link) => {
                  const active = isActive(link.href);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition",
                          active ? "bg-forest text-cream" : "text-ink/75 hover:bg-forest/5 hover:text-forest"
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <link.icon className={cn("h-4 w-4", active ? "text-lime" : "text-moss")} />
                          {link.label}
                        </span>
                        <ChevronRight className={cn("h-4 w-4", active ? "text-lime/70" : "text-stone-300")} />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 border-t border-line pt-4">
                {loading ? (
                  <div className="h-20 animate-pulse rounded-2xl bg-forest/10" />
                ) : user ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/70 p-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-lime">{initials(user.name)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                        <p className="truncate text-[11px] text-muted">{user.email}</p>
                      </div>
                      <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-forest">{user.role}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link href={dashboardPath} onClick={() => setOpen(false)} className={buttonClasses("primary", "sm", "w-full")}>
                        <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
                      </Link>
                      <Link href={profileHref} onClick={() => setOpen(false)} className={buttonClasses("outline", "sm", "w-full")}>
                        <UserRound className="h-3.5 w-3.5" /> Profile
                      </Link>
                    </div>
                    <button onClick={closeAndLogout} className={buttonClasses("ghost", "sm", "w-full justify-start text-rose-600 hover:bg-rose-50")}>
                      <LogOut className="h-3.5 w-3.5" /> Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Link href="/login" onClick={() => setOpen(false)} className={buttonClasses("outline", "sm", "w-full")}>
                      Login
                    </Link>
                    <Link href="/register" onClick={() => setOpen(false)} className={buttonClasses("primary", "sm", "w-full")}>
                      Create an account <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
