import type { RequestStatus } from "./types";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** Readable amount: normal values keep full precision, absurd ones go exponential. */
function formatAmount(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) >= 1e12) return n.toExponential(1).replace("e+", "e");
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export const BDT = (value: number | null | undefined): string => `৳${formatAmount(value)}`;

export const kg = (value: number | null | undefined): string => `${formatAmount(value)} kg`;

/** Short form for large marketing numbers, e.g. 1.2M / 18.4K. */
export const compactNumber = (value: number | null | undefined): string => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0";
  // Compact notation still spells out absurd values; keep the UI readable.
  if (Math.abs(n) >= 1e15) return n.toExponential(1).replace("e+", "e");
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
};

export function formatDate(value?: string | Date | null, withTime = false): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function timeAgo(value?: string): string {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export const STATUS_LABELS: Record<RequestStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SCHEDULED: "Scheduled",
  COLLECTED: "Collected",
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Tailwind classes per request status (soft badges). */
export const STATUS_STYLES: Record<RequestStatus, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 ring-amber-200",
  APPROVED: "bg-sky-50 text-sky-700 ring-sky-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
  SCHEDULED: "bg-violet-50 text-violet-700 ring-violet-200",
  COLLECTED: "bg-orange-50 text-orange-700 ring-orange-200",
  AWAITING_PAYMENT: "bg-yellow-50 text-yellow-800 ring-yellow-300",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  COMPLETED: "bg-lime-soft text-forest ring-lime/60",
  CANCELLED: "bg-stone-100 text-stone-600 ring-stone-200",
};

export const PAYMENT_STYLES: Record<string, string> = {
  UNPAID: "bg-stone-100 text-stone-600 ring-stone-200",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  FAILED: "bg-rose-50 text-rose-700 ring-rose-200",
  CANCELLED: "bg-stone-100 text-stone-600 ring-stone-200",
};

/** Emoji used as a friendly fallback if a category image is missing. */
export const CATEGORY_EMOJI: Record<string, string> = {
  plastic: "🧴",
  paper: "📰",
  glass: "🫙",
  metal: "🥫",
  organic: "🍃",
  "e-waste": "🔌",
  ewaste: "🔌",
  electronics: "🔌",
  textile: "👕",
  rubber: "🛞",
};

export function categoryEmoji(name: string): string {
  const key = name.toLowerCase().replace(/\s+/g, "-");
  return CATEGORY_EMOJI[key] || CATEGORY_EMOJI[key.replace("e--waste", "e-waste")] || "♻️";
}

export const TIME_SLOTS = ["09:00 - 11:00", "11:00 - 13:00", "14:00 - 16:00", "16:00 - 18:00"];

export function toInputDate(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Page numbers to show in a compact pagination control around the current page. */
export function pageWindow(page: number, pages: number, size = 5): number[] {
  if (pages <= size) return Array.from({ length: pages }, (_, i) => i + 1);
  let start = Math.max(1, page - Math.floor(size / 2));
  const end = Math.min(pages, start + size - 1);
  start = Math.max(1, end - size + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Builds a steady 6-month window ending at the current month for charts. */
export function lastMonths(count = 6): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

export function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
}
