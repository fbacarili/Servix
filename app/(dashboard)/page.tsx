import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatARS } from "@/lib/money";
import { getCurrentMonthParam, getDateRange, getMonthRange } from "@/lib/date-range";
import { enforceCompanyAdmin } from "@/lib/team-access";
import { Plus } from "lucide-react";

async function getCounts() {
  const supabase = await createClient();
  const { from, to } = getDateRange("today");

  const [{ count: pendingBudget }, { count: readyForPickup }, { data: todayPayments }, { data: profitRows }] =
    await Promise.all([
      supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "presupuesto"),
      // "Listos para entregar" agrupa reparado + sin_reparacion: en ambos
      // casos el equipo está a la espera de que el cliente lo retire.
      supabase
        .from("repairs")
        .select("id", { count: "exact", head: true })
        .in("status", ["reparado", "sin_reparacion"]),
      supabase.from("payments").select("amount").gte("payment_date", from.toISOString()).lte("payment_date", to.toISOString()),
      // Misma convención que "Ganancias por mes" (getMonthlyEarnings): se
      // agrupa por entry_date, no por cuándo se cargó la ganancia — así
      // "Ganancia total" de esta tarjeta es la versión diaria del mismo
      // cálculo que la sección de abajo muestra a nivel mensual.
      supabase.from("repairs").select("profit_amount").gte("entry_date", from.toISOString()).lte("entry_date", to.toISOString()),
    ]);

  return {
    pendingBudget: pendingBudget ?? 0,
    readyForPickup: readyForPickup ?? 0,
    todayTotal: (todayPayments ?? []).reduce((sum, payment) => sum + payment.amount, 0),
    todayProfit: (profitRows ?? []).reduce((sum, row) => sum + row.profit_amount, 0),
  };
}

async function getMonthlyEarnings(monthParam: string) {
  const supabase = await createClient();
  const { from, to } = getMonthRange(monthParam);

  const { data } = await supabase
    .from("repairs")
    .select("total_amount, profit_amount")
    .gte("entry_date", from.toISOString())
    .lt("entry_date", to.toISOString());

  const rows = data ?? [];

  return {
    count: rows.length,
    totalBilled: rows.reduce((sum, row) => sum + row.total_amount, 0),
    totalProfit: rows.reduce((sum, row) => sum + row.profit_amount, 0),
  };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await enforceCompanyAdmin();

  const { month } = await searchParams;
  const monthParam = month || getCurrentMonthParam();

  const [counts, monthly] = await Promise.all([getCounts(), getMonthlyEarnings(monthParam)]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Button asChild size="lg">
          <Link href="/repairs/new">
            <Plus className="size-4" />
            Nueva reparación
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Link href="/repairs?status=presupuesto">
          <Card className="transition-colors hover:border-primary/50 hover:bg-muted/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Esperando aprobación</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold sm:text-3xl">{counts.pendingBudget}</CardContent>
          </Card>
        </Link>
        <Link href="/repairs?status=listos">
          <Card className="transition-colors hover:border-primary/50 hover:bg-muted/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Listos para entregar</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold sm:text-3xl">{counts.readyForPickup}</CardContent>
          </Card>
        </Link>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Caja de hoy</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold text-primary sm:text-3xl">{formatARS(counts.todayTotal)}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ganancia de hoy</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold text-primary sm:text-3xl">{formatARS(counts.todayProfit)}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ganancias por mes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="month">Mes</Label>
              <Input id="month" name="month" type="month" defaultValue={monthParam} className="w-40" />
            </div>
            <Button type="submit" variant="secondary">
              Ver
            </Button>
          </form>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total facturado</p>
              <p className="text-2xl font-semibold text-primary">{formatARS(monthly.totalBilled)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Ganancia del mes</p>
              <p className="text-2xl font-semibold text-primary">{formatARS(monthly.totalProfit)}</p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            {monthly.count} reparación{monthly.count === 1 ? "" : "es"} ingresada{monthly.count === 1 ? "" : "s"} en
            el período.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial de reparaciones</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Buscá por número de orden, cliente, DNI o teléfono, o revisá el listado completo.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/repairs">Ver historial</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
