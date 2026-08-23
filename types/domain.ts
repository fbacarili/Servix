// Los enums de negocio se declaran a mano en vez de derivarlos de Database:
// las columnas correspondientes son `text` con CHECK constraint (no ENUM
// nativo de Postgres), así que `supabase gen types` las tipa como `string`
// genérico. Estos tipos deben reflejar exactamente los valores permitidos
// por los CHECK de supabase/migrations/20260101000001_init_schema.sql.

export type RepairStatus =
  | "ingresado"
  | "presupuesto"
  | "aceptado"
  | "rechazado"
  | "reparado"
  | "sin_reparacion"
  | "retirado_sin_reparacion"
  | "retirado_y_reparado";

export const REPAIR_STATUS_LABELS: Record<RepairStatus, string> = {
  ingresado: "Ingresado",
  presupuesto: "Presupuesto",
  aceptado: "Aceptado",
  rechazado: "Rechazado",
  reparado: "Reparado",
  sin_reparacion: "Sin reparación",
  retirado_sin_reparacion: "Retirado sin reparación",
  retirado_y_reparado: "Retirado y reparado",
};

// Refleja la máquina de estados definida en la base de datos
// (validate_repair_status_transition, migración init_schema.sql).
export const REPAIR_STATUS_TRANSITIONS: Record<RepairStatus, RepairStatus[]> = {
  ingresado: ["presupuesto", "sin_reparacion"],
  presupuesto: ["aceptado", "rechazado"],
  aceptado: ["reparado"],
  rechazado: ["retirado_sin_reparacion"],
  reparado: ["retirado_y_reparado"],
  sin_reparacion: ["retirado_sin_reparacion"],
  retirado_sin_reparacion: [],
  retirado_y_reparado: [],
};

// Estados a partir de los cuales la reparación se considera "cerrada" (no
// admite más transiciones) — usado por la UI para dejar de mostrar acciones.
export const TERMINAL_REPAIR_STATUSES: RepairStatus[] = ["retirado_sin_reparacion", "retirado_y_reparado"];

export function isRepairStatus(value: string): value is RepairStatus {
  return value in REPAIR_STATUS_LABELS;
}

export type PaymentMethod = "cash" | "transfer" | "card" | "other";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
  other: "Otro",
};

export type RepairItemType = "part" | "labor" | "other";

export const REPAIR_ITEM_TYPE_LABELS: Record<RepairItemType, string> = {
  part: "Repuesto",
  labor: "Mano de obra",
  other: "Otro",
};

export type DeliveryType = "retirado_reparado" | "retirado_sin_reparacion";

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  retirado_reparado: "Retirado y reparado",
  retirado_sin_reparacion: "Retirado sin reparación",
};

export type UserRole = "admin" | "technician";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  technician: "Técnico",
};

export function isUserRole(value: string): value is UserRole {
  return value in USER_ROLE_LABELS;
}

// Categorías del sistema sembradas en la migración inicial. El formulario de
// "Nueva reparación" usa este mapa fijo para decidir qué campos mostrar según
// la categoría — decisión tomada para evitar un motor de formularios dinámico
// que no era un requisito de negocio concreto.
export const CATEGORY_FIELD_CONFIG: Record<string, { showPasswordPattern: boolean; showSerialNumber: boolean }> = {
  celular: { showPasswordPattern: true, showSerialNumber: true },
  tablet: { showPasswordPattern: true, showSerialNumber: true },
  notebook: { showPasswordPattern: true, showSerialNumber: true },
  pc: { showPasswordPattern: true, showSerialNumber: false },
  consola: { showPasswordPattern: false, showSerialNumber: true },
  televisor: { showPasswordPattern: false, showSerialNumber: true },
  otro: { showPasswordPattern: true, showSerialNumber: true },
};

export const DEFAULT_CATEGORY_FIELD_CONFIG = { showPasswordPattern: true, showSerialNumber: true };

// Suscripciones/licencias (gestión manual, ver
// supabase/migrations/20260101000004_subscriptions.sql). `status` es el
// valor que carga a mano un platform admin — nunca lo escribe el sistema
// solo. El acceso efectivo (¿puede usar la app ahora mismo?) se calcula a
// partir de este valor + las fechas, sin persistirse (ver lib/subscription.ts
// cuando se implemente el bloqueo en la Fase 5 del plan de suscripciones).
export type SubscriptionStatus = "TRIAL" | "ACTIVE" | "PAST_DUE" | "SUSPENDED" | "CANCELLED";

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  TRIAL: "Prueba",
  ACTIVE: "Activa",
  PAST_DUE: "Vencida (en gracia)",
  SUSPENDED: "Suspendida",
  CANCELLED: "Cancelada",
};

export function isSubscriptionStatus(value: string): value is SubscriptionStatus {
  return value in SUBSCRIPTION_STATUS_LABELS;
}

// Preparado para automatizar cobros a futuro — no se implementa ningún
// proveedor todavía, todo arranca en MANUAL.
export type PaymentProvider = "MANUAL" | "MERCADOPAGO" | "STRIPE";

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  MANUAL: "Manual",
  MERCADOPAGO: "Mercado Pago",
  STRIPE: "Stripe",
};

// Estado "de vidriera" para el panel admin: a diferencia de SubscriptionStatus
// (100% manual), esto SÍ se recalcula en base a la fecha — para que el admin
// vea "vencida"/"próxima a vencer" aunque `status` todavía diga ACTIVE. Nunca
// se guarda en la base, se computa al leer (ver lib/subscription-display.ts).
export type SubscriptionDisplayStatus = "TRIAL" | "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "SUSPENDED" | "CANCELLED";

export const SUBSCRIPTION_DISPLAY_LABELS: Record<SubscriptionDisplayStatus, string> = {
  TRIAL: "Prueba",
  ACTIVE: "Activa",
  EXPIRING_SOON: "Próxima a vencer",
  EXPIRED: "Vencida",
  SUSPENDED: "Suspendida",
  CANCELLED: "Cancelada",
};

export function isSubscriptionDisplayStatus(value: string): value is SubscriptionDisplayStatus {
  return value in SUBSCRIPTION_DISPLAY_LABELS;
}

// Etiquetas para el historial/auditoría (Fase 6) — `action` es el texto
// libre que graba cada función admin_* en subscription_events (ver
// supabase/migrations/20260101000005_admin_subscription_actions.sql). Si
// aparece una acción no listada acá (por ejemplo, cargada a mano por SQL) se
// muestra el valor crudo en vez de romper.
export const SUBSCRIPTION_EVENT_ACTION_LABELS: Record<string, string> = {
  activated: "Activación",
  suspended: "Suspensión",
  cancelled: "Cancelación",
  trial_started: "Inicio/reinicio de prueba",
  status_changed: "Cambio de estado",
  period_changed: "Cambio de vencimiento",
};
