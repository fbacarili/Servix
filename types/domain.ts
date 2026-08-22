import type { Database } from "@/types/database";

export type RepairStatus = Database["public"]["Tables"]["repairs"]["Row"]["status"];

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

export type PaymentMethod = Database["public"]["Tables"]["payments"]["Row"]["payment_method"];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
  other: "Otro",
};

export type RepairItemType = Database["public"]["Tables"]["repair_items"]["Row"]["item_type"];

export const REPAIR_ITEM_TYPE_LABELS: Record<RepairItemType, string> = {
  part: "Repuesto",
  labor: "Mano de obra",
  other: "Otro",
};

export type DeliveryType = Database["public"]["Tables"]["deliveries"]["Row"]["delivery_type"];

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  retirado_reparado: "Retirado y reparado",
  retirado_sin_reparacion: "Retirado sin reparación",
};

export type UserRole = Database["public"]["Tables"]["profiles"]["Row"]["role"];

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
