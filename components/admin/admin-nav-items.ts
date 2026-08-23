import { LayoutDashboard, Building2 } from "lucide-react";
import type { NavItem } from "@/components/layout/nav-items";

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/companies", label: "Empresas", icon: Building2 },
];
