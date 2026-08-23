import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Wrench, Truck, Wallet, Users, Settings } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  // Un técnico (types/domain.ts UserRole) solo tiene acceso al panel de
  // reparaciones — todo lo demás (ganancias, caja, proveedores, equipo,
  // configuración) es de administrador. Ver lib/team-access.ts para el
  // bloqueo del lado del servidor de cada página; esto solo oculta el ítem.
  adminOnly?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { href: "/repairs", label: "Reparaciones", icon: Wrench },
  { href: "/suppliers", label: "Proveedores", icon: Truck, adminOnly: true },
  { href: "/cash", label: "Caja", icon: Wallet, adminOnly: true },
  { href: "/team", label: "Equipo", icon: Users, adminOnly: true },
  { href: "/settings", label: "Configuración", icon: Settings, adminOnly: true },
];
