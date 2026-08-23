import Link from "next/link";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";

const TITLE = "Panel SERVIX";

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
            S
          </span>
          <span className="truncate text-lg font-semibold">{TITLE}</span>
        </div>
        <SidebarNav variant="admin" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between bg-sidebar px-4 text-sidebar-foreground md:bg-background md:text-foreground md:border-b">
          <div className="flex items-center gap-2 md:hidden">
            <MobileNav title={TITLE} variant="admin" />
            <Link href="/admin" className="flex items-center gap-2 font-semibold">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
                S
              </span>
              <span className="truncate">{TITLE}</span>
            </Link>
          </div>
          <div className="hidden md:block" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground md:inline">{email}</span>
            <form action={signOut}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:hover:bg-muted md:hover:text-foreground"
              >
                Cerrar sesión
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 bg-background p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
