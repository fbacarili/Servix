import Link from "next/link";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import type { UserRole } from "@/types/domain";

export function AppShell({
  companyName,
  fullName,
  role,
  children,
}: {
  companyName: string;
  fullName: string;
  role: UserRole;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r bg-muted/20 p-4 md:flex md:flex-col">
        <div className="mb-6 px-2 text-lg font-semibold truncate">{companyName}</div>
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <div className="flex items-center gap-2 md:hidden">
            <MobileNav companyName={companyName} />
            <Link href="/" className="font-semibold truncate">
              {companyName}
            </Link>
          </div>
          <div className="hidden md:block" />
          <UserMenu fullName={fullName} role={role} />
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
