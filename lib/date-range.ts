export type CashRange = "today" | "week" | "month" | "custom";

export const CASH_RANGES: CashRange[] = ["today", "week", "month", "custom"];

export function isCashRange(value: string): value is CashRange {
  return (CASH_RANGES as string[]).includes(value);
}

export function getDateRange(range: CashRange, fromParam?: string, toParam?: string): { from: Date; to: Date } {
  const now = new Date();
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);

  if (range === "custom" && fromParam && toParam) {
    return {
      from: new Date(`${fromParam}T00:00:00`),
      to: new Date(`${toParam}T23:59:59.999`),
    };
  }

  if (range === "week") {
    const from = new Date(now);
    const day = from.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    from.setDate(from.getDate() - diffToMonday);
    from.setHours(0, 0, 0, 0);
    return { from, to };
  }

  if (range === "month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { from, to };
  }

  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  return { from, to };
}

export function getCurrentMonthParam(): string {
  return new Date().toISOString().slice(0, 7);
}

// `monthParam` en formato "YYYY-MM". `to` es el primer día del mes
// siguiente (límite exclusivo), para poder filtrar con `.lt("entry_date", to)`.
export function getMonthRange(monthParam: string): { from: Date; to: Date } {
  const [yearStr, monthStr] = monthParam.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    const now = new Date();
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }

  return {
    from: new Date(year, month - 1, 1),
    to: new Date(year, month, 1),
  };
}
