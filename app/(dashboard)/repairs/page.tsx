import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/repairs/status-badge";
import { formatARS } from "@/lib/money";
import type { RepairStatus } from "@/types/domain";
import { Plus } from "lucide-react";

async function getRepairs(query: string) {
  const supabase = await createClient();
  const trimmed = query.trim();

  let repairsQuery = supabase
    .from("repairs")
    .select("id, order_number, status, entry_date, balance, customers(full_name)")
    .order("entry_date", { ascending: false })
    .limit(50);

  if (trimmed) {
    const safe = trimmed.replace(/[,()]/g, " ").trim();

    const { data: matchingCustomers } = await supabase
      .from("customers")
      .select("id")
      .or(`full_name.ilike.%${safe}%,dni.ilike.%${safe}%,phone.ilike.%${safe}%`);

    const customerIds = (matchingCustomers ?? []).map((c) => c.id);
    const orParts = [`order_number.ilike.%${safe}%`];
    if (customerIds.length > 0) {
      orParts.push(`customer_id.in.(${customerIds.join(",")})`);
    }
    repairsQuery = repairsQuery.or(orParts.join(","));
  }

  const { data } = await repairsQuery;
  return data ?? [];
}

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const repairs = await getRepairs(q ?? "");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Reparaciones</h1>
        <Button asChild>
          <Link href="/repairs/new">
            <Plus className="size-4" />
            Nueva reparación
          </Link>
        </Button>
      </div>

      <form className="flex gap-2">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Buscar por orden, nombre, DNI o teléfono..."
          className="max-w-md"
        />
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>

      {repairs.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No se encontraron reparaciones.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {repairs.map((repair) => (
            <Link key={repair.id} href={`/repairs/${repair.id}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardContent className="flex flex-wrap items-center justify-between gap-2 py-4">
                  <div>
                    <p className="font-medium">{repair.order_number}</p>
                    <p className="text-sm text-muted-foreground">{repair.customers?.full_name}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">
                        {new Date(repair.entry_date).toLocaleDateString("es-AR")}
                      </p>
                      <p>Saldo: {formatARS(repair.balance ?? 0)}</p>
                    </div>
                    <StatusBadge status={repair.status as RepairStatus} />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
