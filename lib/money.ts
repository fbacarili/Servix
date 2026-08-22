// Los montos viajan como string (numeric de Postgres) para no perder precisión
// en el transporte JSON. Toda suma/resta que importa (totales, saldos) ya se
// calcula en la base de datos vía triggers (ver migración init_schema.sql) —
// estos helpers son solo para formateo y para inputs de formularios.

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export function formatARS(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  return currencyFormatter.format(amount);
}

export function parseARSInput(value: string): string {
  const normalized = value.replace(/[^\d,.-]/g, "").replace(",", ".");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
}
