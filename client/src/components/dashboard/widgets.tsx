"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { monthLabel, STATUS_LABELS, cn } from "@/lib/utils";
import type { RequestStatus } from "@/lib/types";

/* --------------------------------- Widgets -------------------------------- */

const TONES = {
  forest: "bg-forest text-lime",
  lime: "bg-lime text-forest",
  clay: "bg-clay/15 text-clay",
  moss: "bg-moss/10 text-moss",
  sky: "bg-sky-100 text-sky-700",
  amber: "bg-amber-100 text-amber-700",
} as const;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "forest",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="min-w-0 rounded-3xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-30px_rgba(15,61,46,0.4)]">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl max-[400px]:hidden", TONES[tone])}>
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-3 break-words font-display text-2xl font-bold leading-tight text-ink sm:text-[1.7rem]">{value}</p>
      {hint && <p className="mt-1.5 text-[11.5px] text-muted">{hint}</p>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-3xl border border-line bg-white p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-base font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex min-w-0 flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">{eyebrow}</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------- Charts --------------------------------- */

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: "#f59e0b",
  APPROVED: "#0ea5e9",
  REJECTED: "#f43f5e",
  SCHEDULED: "#8b5cf6",
  COLLECTED: "#f97316",
  AWAITING_PAYMENT: "#eab308",
  PAID: "#10b981",
  COMPLETED: "#84cc16",
  CANCELLED: "#a8a29e",
};

const PALETTE = ["#0f3d2e", "#2f8a63", "#84cc16", "#c8e86b", "#dd7a4f", "#8b5cf6", "#0ea5e9", "#f59e0b"];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2ded1",
  background: "#ffffff",
  fontSize: 12,
  padding: "8px 12px",
  boxShadow: "0 10px 30px -15px rgba(15,61,46,0.3)",
};

export function StatusDonut({ data, height = 220 }: { data: { status: RequestStatus; count: number }[]; height?: number }) {
  const items = data.filter((d) => d.count > 0).map((d) => ({ name: STATUS_LABELS[d.status] || d.status, value: d.count, color: STATUS_COLORS[d.status] || "#a8a29e" }));
  if (!items.length) return <ChartEmpty height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={items} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3} strokeWidth={2} stroke="#fff">
          {items.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, lineHeight: "1.6rem" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function CategoryBars({ data, height = 240 }: { data: { name: string; weight: number }[]; height?: number }) {
  if (!data.length) return <ChartEmpty height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="#eee9dd" />
        <XAxis type="number" tick={{ fontSize: 10, fill: "#64716a" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 11, fill: "#14231c" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Number(value).toLocaleString()} kg`, "Weight"]} cursor={{ fill: "#f3f1e8" }} />
        <Bar dataKey="weight" radius={[0, 8, 8, 0]} barSize={16}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyBars({ data, color = "#0f3d2e", valueLabel = "Requests", height = 250 }: { data: { month: string; value: number }[]; color?: string; valueLabel?: string; height?: number }) {
  const chartData = data.map((d) => ({ ...d, label: monthLabel(d.month) }));
  if (!chartData.length) return <ChartEmpty height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} margin={{ left: -14, right: 8, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#eee9dd" />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64716a" }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64716a" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [Number(value).toLocaleString(), valueLabel]} cursor={{ fill: "#f3f1e8" }} />
        <Bar dataKey="value" fill={color} radius={[8, 8, 0, 0]} maxBarSize={38} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RevenueArea({ data, height = 250 }: { data: { month: string; revenue: number }[]; height?: number }) {
  const chartData = data.map((d) => ({ ...d, label: monthLabel(d.month) }));
  if (!chartData.length) return <ChartEmpty height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ left: -8, right: 8, top: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f8a63" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#2f8a63" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#eee9dd" />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64716a" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "#64716a" }} axisLine={false} tickLine={false} width={54} tickFormatter={(v) => `৳${Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : v}`} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`৳${Number(value).toLocaleString()}`, "Revenue"]} />
        <Area type="monotone" dataKey="revenue" stroke="#2f8a63" strokeWidth={2.5} fill="url(#revenueFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function RecycledDonut({ recycled, nonRecycled, height = 220 }: { recycled: number; nonRecycled: number; height?: number }) {
  const items = [
    { name: "Recyclable", value: recycled, color: "#84cc16" },
    { name: "Non-recyclable", value: nonRecycled, color: "#dd7a4f" },
  ];
  if (!recycled && !nonRecycled) return <ChartEmpty height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={items} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3} strokeWidth={2} stroke="#fff">
          {items.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Number(value).toLocaleString()} kg`]} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ChartEmpty({ height = 220 }: { height?: number }) {
  return (
    <div style={{ height }} className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-cream/40 text-center">
      <p className="text-xs font-semibold text-ink/60">No data yet</p>
      <p className="text-[11px] text-muted">Chart will appear as activity comes in.</p>
    </div>
  );
}
