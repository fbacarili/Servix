import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CashFilters } from "@/components/cash/cash-filters";
import { formatARS } from "@/lib/money";
import { getDateRange, isCashRange, type CashRange } from "@/lib/date-range";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/domain";

export default async function CashPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const { range: rangeParam, from: fromParam, to: toParam } = await searchParams;
  const range: CashRange = rangeParam && isCashRange(rangeParam) ? rangeParam : "today";
  const { from, to } = getDateRange(range, fromParam, toParam);

  const supabase = await createClient();
  const { data: payments } = await supabase
    .from("payments")
    .select("id, amount, payment_method, payment_date, repairs(order_number, customers(full_name))")
    .gte("payment_date", from.toISOString())
    .lte("payment_date", to.toISOString())
    .order("payment_date", { ascending: false });

  const list = payments ?? [];
  const totals = list.reduce(
    (acc, payment) => {
      const method = payment.payment_method as PaymentMethod;
      acc[method] = (acc[method] ?? 0) + payment.amount;
      acc.total += payment.amount;
      return acc;
    },
    { cash: 0, transfer: 0, card: 0, other: 0, total: 0 } as Record<PaymentMethod, number> & { total: number },
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Caja</h1>

      <CashFilters range={range} from={fromParam} to={toParam} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
          <Card key={method}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {PAYMENT_METHOD_LABELS[method]}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-semibold">{formatARS(totals[method])}</CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{formatARS(totals.total)}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detalle</CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay pagos registrados en este período.</p>
          ) : (
            <div className="space-y-2">
              {list.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between border-b pb-2 text-sm last:border-0 last:pb-0"
                >
                  <div>
                    <p>{payment.repairs?.customers?.full_name}</p>
                    <p className="text-muted-foreground">
                      {payment.repairs?.order_number} ·{" "}
                      {PAYMENT_METHOD_LABELS[payment.payment_method as PaymentMethod]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatARS(payment.amount)}</p>
                    <p className="text-muted-foreground">{new Date(payment.payment_date).toLocaleString("es-AR")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
