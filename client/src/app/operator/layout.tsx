"use client";

import { ClipboardList, LayoutDashboard, Recycle } from "lucide-react";
import { Suspense } from "react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { DashboardFallback } from "@/components/dashboard/fallback";

const nav: NavItem[] = [
  { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/operator/requests", label: "Assigned Requests", icon: ClipboardList },
  { href: "/operator/recycling", label: "Recycling", icon: Recycle },
];

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell role="OPERATOR" nav={nav}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}
