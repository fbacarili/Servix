import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SUBSCRIPTION_STATUS_LABELS, type SubscriptionStatus } from "@/types/domain";

async function getSummary() {
  const supabase = await createClient();
  const { data } = await supabase.from("subscriptions").select("status");
  const rows = data ?? [];

  const counts: Record<SubscriptionStatus, number> = {
    TRIAL: 0,
    ACTIVE: 0,
    PAST_DUE: 0,
    SUSPENDED: 0,
    CANCELLED: 0,
  };

  for (const row of rows) {
    const status = row.status as SubscriptionStatus;
    if (status in counts) {
      counts[status] += 1;
    }
  }

  return { total: rows.length, counts };
}

export default async function AdminHomePage() {
  const { total, counts } = await getSummary();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Resumen</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total empresas</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold sm:text-3xl">{total}</CardContent>
        </Card>
        {(Object.entries(SUBSCRIPTION_STATUS_LABELS) as [SubscriptionStatus, string][]).map(([status, label]) => (
          <Card key={status}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold sm:text-3xl">{counts[status]}</CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empresas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            El listado buscable y filtrable de empresas, con acciones de activar/suspender, se implementa en las
            próximas fases.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
