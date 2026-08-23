import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { checkIsPlatformAdmin } from "@/lib/platform-admin";
import { enforceSubscriptionAccess } from "@/lib/subscription-access";
import type { UserRole } from "@/types/domain";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, company_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  const [{ data: company }, isPlatformAdmin] = await Promise.all([
    supabase.from("companies").select("name").eq("id", profile.company_id).single(),
    checkIsPlatformAdmin(),
  ]);

  // Bloqueo del lado del servidor: se ejecuta acá (Server Component, no se
  // puede saltear desde el cliente) para toda la sección tenant-facing de la
  // app. Las dos páginas de impresión que viven fuera de este grupo de rutas
  // (app/repairs/[id]/ticket y .../receipt) hacen su propio chequeo.
  await enforceSubscriptionAccess(profile.company_id, isPlatformAdmin);

  return (
    <AppShell
      companyName={company?.name ?? ""}
      fullName={profile.full_name}
      role={profile.role as UserRole}
      isPlatformAdmin={isPlatformAdmin}
    >
      {children}
    </AppShell>
  );
}
