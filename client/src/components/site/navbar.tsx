"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { buttonClasses } from "@/components/ui";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Categories" },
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

  useEffect(() => {
    setOpen(false);
    setDropdown(false);
  }, [pathname]);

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

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-transparent transition-all duration-300",
        scrolled ? "border-line bg-cream/85 shadow-[0_10px_30px_-22px_rgba(15,61,46,0.4)] backdrop-blur-xl" : "bg-cream/60 backdrop-blur-md"
      )}
    >
      <nav className="container-x flex h-[4.5rem] items-center justify-between gap-4">
        <Logo />

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  isActive(link.href) ? "bg-forest/5 text-forest" : "text-ink/70 hover:bg-forest/5 hover:text-forest"
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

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
                  <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-line" />
                    <Link href={user.role === "CUSTOMER" ? "/dashboard/profile" : dashboardPath} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-forest/5">
                      <UserRound className="h-4 w-4 text-moss" /> Profile
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                    >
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

        <button
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/60 text-forest lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile panel */}
      {open && (
        <div className="border-t border-line bg-cream px-5 pb-6 pt-3 lg:hidden">
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "block rounded-xl px-3 py-2.5 text-sm font-medium",
                    isActive(link.href) ? "bg-forest/5 text-forest" : "text-ink/75 hover:bg-forest/5"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            {user ? (
              <>
                <div className="mb-1 flex items-center gap-2 px-1">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-xs font-bold text-lime">{initials(user.name)}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </div>
                <Link href={dashboardPath} className={buttonClasses("primary", "sm")}>
                  Go to Dashboard
                </Link>
                <button
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className={buttonClasses("outline", "sm", "text-rose-600 border-rose-200")}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={buttonClasses("outline", "sm")}>Login</Link>
                <Link href="/register" className={buttonClasses("primary", "sm")}>Create an account</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
