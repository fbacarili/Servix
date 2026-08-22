import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatARS } from "@/lib/money";
import { getDateRange } from "@/lib/date-range";
import { Plus } from "lucide-react";

async function getCounts() {
  const supabase = await createClient();
  const { from, to } = getDateRange("today");

  const [
    { count: pendingBudget },
    { count: readyForPickup },
    { count: notRepaired },
    { data: todayPayments },
    { data: profitRows },
  ] = await Promise.all([
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "presupuesto"),
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "reparado"),
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "sin_reparacion"),
    supabase.from("payments").select("amount").gte("payment_date", from.toISOString()).lte("payment_date", to.toISOString()),
    supabase.from("repairs").select("profit_amount"),
  ]);

  return {
    pendingBudget: pendingBudget ?? 0,
    readyForPickup: readyForPickup ?? 0,
    notRepaired: notRepaired ?? 0,
    todayTotal: (todayPayments ?? []).reduce((sum, payment) => sum + payment.amount, 0),
    totalProfit: (profitRows ?? []).reduce((sum, row) => sum + row.profit_amount, 0),
  };
}

export default async function DashboardPage() {
  const counts = await getCounts();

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

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Esperando aprobación</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{counts.pendingBudget}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Listos para entregar</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{counts.readyForPickup}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sin reparación</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{counts.notRepaired}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Caja de hoy</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{formatARS(counts.todayTotal)}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ganancia total</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{formatARS(counts.totalProfit)}</CardContent>
        </Card>
      </div>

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
