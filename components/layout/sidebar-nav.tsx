"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { ADMIN_NAV_ITEMS } from "@/components/admin/admin-nav-items";
import type { UserRole } from "@/types/domain";

// Los ítems (con sus íconos, que son referencias a componentes) se importan
// acá adentro en vez de recibirse como prop: SidebarNav es un Client
// Component, pero sus padres (AppShell/AdminShell) son Server Components —
// pasar funciones/componentes como prop entre esa frontera no es
// serializable en RSC.
export function SidebarNav({
  variant,
  userRole,
  onNavigate,
}: {
  variant: "tenant" | "admin";
  userRole?: UserRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items =
    variant === "admin" ? ADMIN_NAV_ITEMS : NAV_ITEMS.filter((item) => userRole === "admin" || !item.adminOnly);

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
