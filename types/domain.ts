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
