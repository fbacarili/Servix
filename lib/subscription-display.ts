import type { SubscriptionDisplayStatus } from "@/types/domain";

// Cuántos días antes del vencimiento se considera "próxima a vencer" en el
// panel admin — puramente informativo, no afecta acceso ni período de gracia.
export const EXPIRING_SOON_THRESHOLD_DAYS = 7;

type SubscriptionForDisplay = {
  status: string;
  current_period_end: string | null;
};

// Deriva el estado "de vidriera" que usa el panel admin para listar/filtrar
// empresas. Nunca escribe nada — `status` sigue siendo la única fuente de
// verdad manual; esto solo decide cómo mostrarlo hoy.
export function getSubscriptionDisplayStatus(
  subscription: SubscriptionForDisplay,
  now: Date = new Date(),
): SubscriptionDisplayStatus {
  if (subscription.status === "SUSPENDED") return "SUSPENDED";
  if (subscription.status === "CANCELLED") return "CANCELLED";
  if (subscription.status === "TRIAL") return "TRIAL";

  if (subscription.current_period_end) {
    const end = new Date(subscription.current_period_end);
    if (now > end) return "EXPIRED";

    const daysUntilExpiry = (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    if (daysUntilExpiry <= EXPIRING_SOON_THRESHOLD_DAYS) return "EXPIRING_SOON";

    return "ACTIVE";
  }

  // ACTIVE/PAST_DUE sin fecha de vencimiento cargada: PAST_DUE sin fecha es
  // ambiguo, se trata como vencida para que no pase desapercibida.
  return subscription.status === "PAST_DUE" ? "EXPIRED" : "ACTIVE";
}
