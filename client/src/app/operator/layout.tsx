"use client";

import { ClipboardList, LayoutDashboard, Recycle, UserRound } from "lucide-react";
import { Suspense } from "react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { DashboardFallback } from "@/components/dashboard/fallback";

const nav: NavItem[] = [
  { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/operator/requests", label: "Assigned Requests", icon: ClipboardList },
  { href: "/operator/recycling", label: "Recycling", icon: Recycle },
  { href: "/operator/profile", label: "Profile", icon: UserRound },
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
