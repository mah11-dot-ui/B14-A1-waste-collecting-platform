"use client";

import { LayoutDashboard, MapPin, Package, Users, ClipboardList } from "lucide-react";
import { Suspense } from "react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { DashboardFallback } from "@/components/dashboard/fallback";

const nav: NavItem[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/requests", label: "Collection Requests", icon: ClipboardList },
  { href: "/admin/categories", label: "Waste Categories", icon: Package },
  { href: "/admin/operators", label: "Operators", icon: Users },
  { href: "/admin/areas", label: "Service Areas", icon: MapPin },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell role="ADMIN" nav={nav}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}
