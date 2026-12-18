"use client";

import { Suspense } from "react";
import { CreditCard, LayoutDashboard, Package, PlusCircle, UserRound } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { DashboardFallback } from "@/components/dashboard/fallback";

const nav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/request-pickup", label: "Request Pickup", icon: PlusCircle },
  { href: "/dashboard/requests", label: "My Requests", icon: Package },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export default function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell role="CUSTOMER" nav={nav}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}
