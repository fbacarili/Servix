import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Resuelve si el usuario autenticado es 'admin' dentro de su propia empresa
// (distinto de platform_admins/is_platform_admin, que es global a SERVIX —
// ver lib/platform-admin.ts). Un técnico solo tiene acceso al panel de
// reparaciones; el resto de las secciones (caja, proveedores, equipo,
// configuración, el dashboard con ganancias) son de administrador.
export async function checkIsCompanyAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_company_admin");
  return data ?? false;
}

// Guard de página: redirige a /repairs (el único lugar al que un técnico
// tiene acceso) en vez de mostrar la sección.
export async function enforceCompanyAdmin(): Promise<void> {
  if (!(await checkIsCompanyAdmin())) {
    redirect("/repairs");
  }
}

// Guard para Server Actions imperativas (no ligadas a un <form>) que ya
// manejan sus propios errores con throw.
export async function assertCompanyAdmin(): Promise<void> {
  if (!(await checkIsCompanyAdmin())) {
    throw new Error("No tenés permisos para realizar esta acción.");
  }
}
