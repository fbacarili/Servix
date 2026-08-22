import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

async function getCounts() {
  const supabase = await createClient();

  const [{ count: pendingBudget }, { count: readyForPickup }, { count: notRepaired }] = await Promise.all([
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "presupuesto"),
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "reparado"),
    supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "sin_reparacion"),
  ]);

  return {
    pendingBudget: pendingBudget ?? 0,
    readyForPickup: readyForPickup ?? 0,
    notRepaired: notRepaired ?? 0,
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

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
          <CardContent className="text-3xl font-semibold">—</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historial de reparaciones</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Todavía no hay reparaciones cargadas. Esta sección se completa en la Fase 3.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/repairs">Ver historial</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
