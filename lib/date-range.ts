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
