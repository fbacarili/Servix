import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/repairs/status-badge";
import { formatARS } from "@/lib/money";
import { getDeviceLabel } from "@/lib/repair-display";
import { REPAIR_STATUS_LABELS, type RepairStatus } from "@/types/domain";

type Filters = {
  q: string;
  status: string;
  categoryId: string;
  from: string;
  to: string;
};

// Conserva el resto de los filtros activos al cambiar solo el estado —
// usado por los chips "Todos/Reparados/No reparados" dentro de "Listos
// para entregar".
function buildStatusHref(filters: Filters, status: string) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.categoryId !== "all") params.set("categoryId", filters.categoryId);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  params.set("status", status);
  return `/repairs?${params.toString()}`;
}

async function getRepairs(filters: Filters) {
  const supabase = await createClient();

  let query = supabase
    .from("repairs")
    .select(
      "id, order_number, status, entry_date, total_amount, balance, brand, model, equipment_type_manual, customers(full_name), equipment_categories(name)",
    )
    .order("entry_date", { ascending: false })
    .limit(100);

  if (filters.status === "listos") {
    // "Listos para entregar" = reparado + sin_reparacion (el equipo está a
    // la espera de que el cliente lo retire, haya podido repararse o no).
    query = query.in("status", ["reparado", "sin_reparacion"]);
  } else if (filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.categoryId !== "all") {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters.from) {
    query = query.gte("entry_date", `${filters.from}T00:00:00`);
  }
  if (filters.to) {
    query = query.lte("entry_date", `${filters.to}T23:59:59.999`);
  }

  const trimmed = filters.q.trim();
  if (trimmed) {
    const safe = trimmed.replace(/[,()]/g, " ").trim();

    const { data: matchingCustomers } = await supabase
      .from("customers")
      .select("id")
      .or(`full_name.ilike.%${safe}%,dni.ilike.%${safe}%,phone.ilike.%${safe}%`)
      .limit(500);

    const customerIds = (matchingCustomers ?? []).map((c) => c.id);
    const orParts = [`order_number.ilike.%${safe}%`];
    if (customerIds.length > 0) {
      orParts.push(`customer_id.in.(${customerIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  const { data } = await query;
  return data ?? [];
}

export default async function RepairsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; categoryId?: string; from?: string; to?: string }>;
}) {
  const { q, status, categoryId, from, to } = await searchParams;

  const filters: Filters = {
    q: q ?? "",
    status: status ?? "all",
    categoryId: categoryId ?? "all",
    from: from ?? "",
    to: to ?? "",
  };

  const supabase = await createClient();
  const [repairs, { data: categories }] = await Promise.all([
    getRepairs(filters),
    supabase.from("equipment_categories").select("id, name").order("name"),
  ]);

  const hasActiveFilters = filters.status !== "all" || filters.categoryId !== "all" || filters.from || filters.to || filters.q;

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

      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1 sm:col-span-2 lg:col-span-2">
          <Label htmlFor="q">Buscar</Label>
          <Input id="q" name="q" defaultValue={filters.q} placeholder="Orden, nombre, DNI o teléfono..." />
        </div>

        <div className="space-y-1">
          <Label htmlFor="status">Estado</Label>
          <Select name="status" defaultValue={filters.status}>
            <SelectTrigger id="status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="listos">Listos para entregar</SelectItem>
              {(Object.entries(REPAIR_STATUS_LABELS) as [RepairStatus, string][]).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="categoryId">Categoría</Label>
          <Select name="categoryId" defaultValue={filters.categoryId}>
            <SelectTrigger id="categoryId" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {(categories ?? []).map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <Label htmlFor="from">Desde</Label>
            <Input id="from" name="from" type="date" defaultValue={filters.from} />
          </div>
          <div className="flex-1 space-y-1">
            <Label htmlFor="to">Hasta</Label>
            <Input id="to" name="to" type="date" defaultValue={filters.to} />
          </div>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
          <Button type="submit">Buscar</Button>
          {hasActiveFilters && (
            <Button asChild variant="ghost">
              <Link href="/repairs">Limpiar filtros</Link>
            </Button>
          )}
        </div>
      </form>

      {["listos", "reparado", "sin_reparacion"].includes(filters.status) && (
        <div className="flex flex-wrap gap-2">
          {[
            { value: "listos", label: "Todos" },
            { value: "reparado", label: "Reparados" },
            { value: "sin_reparacion", label: "No reparados" },
          ].map((chip) => (
            <Button
              key={chip.value}
              asChild
              size="sm"
              variant={filters.status === chip.value ? "default" : "outline"}
            >
              <Link href={buildStatusHref(filters, chip.value)}>{chip.label}</Link>
            </Button>
          ))}
        </div>
      )}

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
                    <p className="text-xs text-muted-foreground">
                      {getDeviceLabel({
                        brand: repair.brand,
                        model: repair.model,
                        categoryName: repair.equipment_categories?.name,
                        equipmentTypeManual: repair.equipment_type_manual,
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">
                        {new Date(repair.entry_date).toLocaleDateString("es-AR")}
                      </p>
                      <p>Total: {formatARS(repair.total_amount)}</p>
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
