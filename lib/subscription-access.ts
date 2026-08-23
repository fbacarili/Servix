import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkIsPlatformAdmin } from "@/lib/platform-admin";

// Motivo del bloqueo — se pasa a /suspended por query param solo para elegir
// el mensaje, nunca decide nada por sí mismo (la decisión ya se tomó acá).
export type SubscriptionAccessReason = "NO_SUBSCRIPTION" | "SUSPENDED" | "CANCELLED" | "TRIAL_EXPIRED" | "EXPIRED";

export type SubscriptionAccessResult =
  | { allowed: true }
  | { allowed: false; reason: SubscriptionAccessReason };

type SubscriptionForAccess = {
  status: string;
  current_period_end: string | null;
  trial_ends_at: string | null;
  grace_period_days: number;
};

// Decide si la empresa tiene acceso AHORA. Distinto de
// getSubscriptionDisplayStatus (lib/subscription-display.ts): esa función es
// solo informativa para el panel admin, esta decide si se bloquea el uso del
// sistema — por eso aplica el período de gracia y falla cerrado (sin fila de
// suscripción = sin acceso) en vez de mostrar un estado "de vidriera".
export function getSubscriptionAccess(
  subscription: SubscriptionForAccess | null,
  now: Date = new Date(),
): SubscriptionAccessResult {
  if (!subscription) return { allowed: false, reason: "NO_SUBSCRIPTION" };

  if (subscription.status === "SUSPENDED") return { allowed: false, reason: "SUSPENDED" };
  if (subscription.status === "CANCELLED") return { allowed: false, reason: "CANCELLED" };

  if (subscription.status === "TRIAL") {
    if (subscription.trial_ends_at && now > new Date(subscription.trial_ends_at)) {
      return { allowed: false, reason: "TRIAL_EXPIRED" };
    }
    return { allowed: true };
  }

  // ACTIVE / PAST_DUE. Sin vencimiento cargado: ACTIVE se trata como "sin
  // fecha límite" (así quedaron las empresas del backfill inicial), pero
  // PAST_DUE sin fecha es ambiguo — no hay desde dónde contar el período de
  // gracia, así que se bloquea (igual que en getSubscriptionDisplayStatus).
  if (!subscription.current_period_end) {
    return subscription.status === "PAST_DUE" ? { allowed: false, reason: "EXPIRED" } : { allowed: true };
  }

  const graceDeadline = new Date(subscription.current_period_end);
  graceDeadline.setDate(graceDeadline.getDate() + subscription.grace_period_days);

  if (now > graceDeadline) return { allowed: false, reason: "EXPIRED" };
  return { allowed: true };
}

// Guard de servidor para usar en layouts/páginas. Un platform admin nunca es
// bloqueado (necesita poder entrar a cualquier empresa para administrarla,
// incluida una suspendida). Redirige a /suspended si corresponde.
export async function enforceSubscriptionAccess(companyId: string, isPlatformAdmin: boolean): Promise<void> {
  if (isPlatformAdmin) return;

  const supabase = await createClient();
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, current_period_end, trial_ends_at, grace_period_days")
    .eq("company_id", companyId)
    .maybeSingle();

  const access = getSubscriptionAccess(subscription);
  if (!access.allowed) {
    redirect(`/suspended?reason=${access.reason}`);
  }
}

// Variante para páginas que todavía no saben si el usuario es platform
// admin (fuera del grupo (dashboard), como el ticket y el comprobante).
export async function enforceSubscriptionAccessForCompany(companyId: string): Promise<void> {
  await enforceSubscriptionAccess(companyId, await checkIsPlatformAdmin());
}

// Resuelve el acceso del usuario autenticado actual sin requerir que quien
// llama ya conozca su company_id — pensado para Server Actions, que se
// pueden invocar directamente (no solo a través de una página que ya haya
// redirigido). get_my_company_id() es la misma función SECURITY DEFINER que
// ya usan las políticas RLS, así que no hace falta pasar por "profiles" a
// mano.
async function resolveCurrentUserAccess(): Promise<SubscriptionAccessResult> {
  if (await checkIsPlatformAdmin()) return { allowed: true };

  const supabase = await createClient();
  const { data: companyId } = await supabase.rpc("get_my_company_id");
  if (!companyId) return { allowed: false, reason: "NO_SUBSCRIPTION" };

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, current_period_end, trial_ends_at, grace_period_days")
    .eq("company_id", companyId)
    .maybeSingle();

  return getSubscriptionAccess(subscription);
}

// Para Server Actions ligadas a un <form action={...}> vía useActionState
// (mismo patrón que signIn/signUp, que ya redirigen así): si el acceso está
// bloqueado, redirige a /suspended en vez de devolver un ActionState.
export async function enforceSubscriptionAccessForCurrentUser(): Promise<void> {
  const access = await resolveCurrentUserAccess();
  if (!access.allowed) {
    redirect(`/suspended?reason=${access.reason}`);
  }
}

// Para Server Actions invocadas de forma imperativa (botones de borrar,
// cambios de estado) que ya manejan sus propios errores con throw — acá
// redirigir sería inconsistente con cómo esas funciones se llaman desde el
// cliente, así que en su lugar se lanza un error como cualquier otra
// validación de esas mismas funciones.
export async function assertSubscriptionAccessForCurrentUser(): Promise<void> {
  const access = await resolveCurrentUserAccess();
  if (!access.allowed) {
    throw new Error("Tu cuenta no tiene acceso activo. Contactá a Servix para regularizar tu situación.");
  }
}
