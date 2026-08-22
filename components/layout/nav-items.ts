import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Wrench, Truck, Wallet, Users, Settings } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/repairs", label: "Reparaciones", icon: Wrench },
  { href: "/suppliers", label: "Proveedores", icon: Truck },
  { href: "/cash", label: "Caja", icon: Wallet },
  { href: "/team", label: "Equipo", icon: Users },
  { href: "/settings", label: "Configuración", icon: Settings },
];
