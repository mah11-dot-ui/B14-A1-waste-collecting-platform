"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Category } from "@/lib/types";
import { Logo } from "@/components/brand";
import { Year } from "@/components/year";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste Categories" },
];

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3V11H9v3h2.3v7h2.2Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.44 13.28c0-3.28-1.75-4.8-4.08-4.8-1.88 0-2.72 1.03-3.19 1.76V8.5H9.79V20h3.38v-6.42c0-1.52.29-2.99 2.17-2.99 1.85 0 1.87 1.73 1.87 3.08V20h3.23v-6.72Z" />
    </svg>
  );
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z" />
    </svg>
  );
}

export function Footer() {
  const { user, dashboardPath } = useAuth();
  const [categories, setCategories] = useState<string[]>([]);
  const exploreLinks = user
    ? [...quickLinks, { href: dashboardPath, label: "Dashboard" }]
    : [...quickLinks, { href: "/login", label: "Login" }, { href: "/register", label: "Register" }];

  useEffect(() => {
    api<{ items: Category[] }>("/api/categories?active=true")
      .then((data) => {
        if (data.items?.length) setCategories(data.items.slice(0, 6).map((c) => c.name));
      })
      .catch(() => {});
  }, []);

  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-cream">
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-lime/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-leaf/20 blur-3xl" />

      <div className="container-x relative py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          {/* Brand */}
          <div className="max-w-sm">
            <Logo dark />
            <p className="mt-5 text-sm leading-relaxed text-cream/65">
              Smart waste collection and recycling for households and businesses. We make it easy to
              dispose of waste responsibly - and turn it back into resources.
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              {[
                { icon: <FacebookIcon className="h-4 w-4" />, label: "Facebook", href: "https://facebook.com" },
                { icon: <InstagramIcon className="h-4 w-4" />, label: "Instagram", href: "https://instagram.com" },
                { icon: <XIcon className="h-3.5 w-3.5" />, label: "X", href: "https://x.com" },
                { icon: <LinkedinIcon className="h-4 w-4" />, label: "LinkedIn", href: "https://linkedin.com" },
                { icon: <YoutubeIcon className="h-4 w-4" />, label: "YouTube", href: "https://youtube.com" },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition hover:border-lime hover:bg-lime hover:text-forest"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-lime">Explore</h4>
            <ul className="mt-4 space-y-2.5">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-cream/65 transition hover:text-cream hover:underline underline-offset-4">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-lime">Categories</h4>
            <ul className="mt-4 space-y-2.5">
              {categories.length === 0 ? (
                <li>
                  <Link href="/waste-categories" className="text-sm text-cream/65 transition hover:text-cream hover:underline underline-offset-4">
                    All waste categories
                  </Link>
                </li>
              ) : (
                categories.map((name) => (
                  <li key={name}>
                    <Link href="/waste-categories" className="text-sm text-cream/65 transition hover:text-cream hover:underline underline-offset-4">
                      {name}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-lime">Get in touch</h4>
            <ul className="mt-4 space-y-3.5 text-sm text-cream/65">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime/80" /> 12 Green Avenue, Dhanmondi, Dhaka 1205, Bangladesh
              </li>
              <li>
                <a href="mailto:hello@ecocollect.com" className="flex items-center gap-2.5 transition hover:text-cream">
                  <Mail className="h-4 w-4 shrink-0 text-lime/80" /> hello@ecocollect.com
                </a>
              </li>
              <li>
                <a href="tel:+8801700000001" className="flex items-center gap-2.5 transition hover:text-cream">
                  <Phone className="h-4 w-4 shrink-0 text-lime/80" /> +880 1700 000001
                </a>
              </li>
            </ul>
            <div className="mt-5 rounded-2xl border border-cream/10 bg-cream/5 p-3.5">
              <p className="text-xs font-semibold text-cream/80">Collection hours</p>
              <p className="mt-1 text-xs text-cream/50">Sat – Thu · 8:00 AM – 8:00 PM</p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-cream/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 pb-24 pt-5 text-xs text-cream/50 sm:flex-row sm:py-5">
          <p>© <Year /> EcoCollect. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="transition hover:text-cream">Privacy Policy</Link>
            <Link href="/terms" className="transition hover:text-cream">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
