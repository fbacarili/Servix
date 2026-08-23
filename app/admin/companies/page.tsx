import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SubscriptionStatusBadge } from "@/components/admin/subscription-status-badge";
import { getSubscriptionDisplayStatus } from "@/lib/subscription-display";
import { SUBSCRIPTION_DISPLAY_LABELS, type SubscriptionDisplayStatus } from "@/types/domain";

type CompanyRow = {
  id: string;
  name: string;
  trade_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  subscription: {
    status: string;
    current_period_end: string | null;
  } | null;
};

// Dos consultas simples + join en JS en vez de un embed de PostgREST: evita
// depender de si companies -> subscriptions vuelve como objeto o como array
// (relación inversa 1:1 vía FK unique) sin poder verificarlo en vivo.
async function getCompanies(): Promise<CompanyRow[]> {
  const supabase = await createClient();

  const [{ data: companies }, { data: subscriptions }] = await Promise.all([
    supabase
      .from("companies")
      .select("id, name, trade_name, email, phone, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("subscriptions").select("company_id, status, current_period_end").limit(1000),
  ]);

  const subscriptionByCompany = new Map((subscriptions ?? []).map((sub) => [sub.company_id, sub]));

  return (companies ?? []).map((company) => ({
    ...company,
    subscription: subscriptionByCompany.get(company.id) ?? null,
  }));
}

export default async function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const statusFilter = status ?? "all";

  const companies = await getCompanies();

  const rows = companies
    .map((company) => ({
      company,
      displayStatus: company.subscription
        ? getSubscriptionDisplayStatus(company.subscription)
        : ("TRIAL" as SubscriptionDisplayStatus),
    }))
    .filter(({ company }) => {
      if (!query) return true;
      const haystack = [company.name, company.trade_name, company.email, company.phone, company.id]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    })
    .filter(({ displayStatus }) => statusFilter === "all" || displayStatus === statusFilter);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Empresas</h1>

      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="q">Buscar</Label>
          <Input id="q" name="q" defaultValue={q ?? ""} placeholder="Nombre, email, teléfono o ID..." />
        </div>

        <div className="space-y-1">
          <Label htmlFor="status">Estado</Label>
          <Select name="status" defaultValue={statusFilter}>
            <SelectTrigger id="status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {(Object.entries(SUBSCRIPTION_DISPLAY_LABELS) as [SubscriptionDisplayStatus, string][]).map(
                ([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end gap-2">
          <Button type="submit">Buscar</Button>
          {(query || statusFilter !== "all") && (
            <Button asChild variant="ghost">
              <Link href="/admin/companies">Limpiar</Link>
            </Button>
          )}
        </div>
      </form>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No se encontraron empresas.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {rows.map(({ company, displayStatus }) => (
            <Link key={company.id} href={`/admin/companies/${company.id}`}>
              <Card className="transition-colors hover:border-primary/50 hover:bg-muted/50">
                <CardContent className="flex flex-wrap items-center justify-between gap-2 py-4">
                  <div>
                    <p className="font-medium">{company.trade_name || company.name}</p>
                    <p className="text-sm text-muted-foreground">{company.email || "Sin email"}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-muted-foreground">
                      {company.subscription?.current_period_end
                        ? `Vence: ${new Date(company.subscription.current_period_end).toLocaleDateString("es-AR")}`
                        : "Sin vencimiento"}
                    </p>
                    <SubscriptionStatusBadge status={displayStatus} />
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
