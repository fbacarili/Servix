import { createClient } from "@/lib/supabase/server";

// Resuelve si el usuario autenticado actual es administrador global de
// SERVIX (tabla platform_admins, separada de profiles.role que es
// intra-empresa — ver supabase/migrations/20260101000004_subscriptions.sql).
export async function checkIsPlatformAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_platform_admin");
  return data ?? false;
}
