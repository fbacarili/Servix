import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkIsPlatformAdmin } from "@/lib/platform-admin";
import { AdminShell } from "@/components/admin/admin-shell";

// Sección separada del dashboard de cada empresa: acá entra únicamente un
// administrador global de SERVIX (platform_admins), nunca un usuario de
// empresa aunque tenga role='admin' en su propio comercio — son conceptos
// distintos a propósito (ver migración de suscripciones).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const isPlatformAdmin = await checkIsPlatformAdmin();

  if (!isPlatformAdmin) {
    redirect("/");
  }

  return <AdminShell email={user.email ?? ""}>{children}</AdminShell>;
}
