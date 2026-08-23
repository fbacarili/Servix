import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionStatusBadge } from "@/components/admin/subscription-status-badge";
import { ActivateSubscriptionDialog } from "@/components/admin/activate-subscription-dialog";
import { SuspendSubscriptionDialog } from "@/components/admin/suspend-subscription-dialog";
import { CancelSubscriptionDialog } from "@/components/admin/cancel-subscription-dialog";
import { RestartTrialDialog } from "@/components/admin/restart-trial-dialog";
import { ChangeStatusDialog } from "@/components/admin/change-status-dialog";
import { ChangePeriodEndDialog } from "@/components/admin/change-period-end-dialog";
import { getSubscriptionDisplayStatus } from "@/lib/subscription-display";
import { Badge } from "@/components/ui/badge";
import {
  SUBSCRIPTION_EVENT_ACTION_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
  type SubscriptionStatus,
} from "@/types/domain";

function InfoRow({ label, value, className }: { label: string; value?: string | null; className?: string }) {
  if (!value) return null;
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatDateTime(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString("es-AR");
}

export default async function AdminCompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: company } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();

  if (!company) {
    notFound();
  }

  const [{ data: subscription }, { data: owner }, { data: events }] = await Promise.all([
    supabase.from("subscriptions").select("*").eq("company_id", id).maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("company_id", id)
      .eq("role", "admin")
      .order("created_at")
      .limit(1)
      .maybeSingle(),
    supabase.rpc("admin_list_subscription_events", { p_company_id: id }),
  ]);

  const displayStatus = subscription ? getSubscriptionDisplayStatus(subscription) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{company.trade_name || company.name}</h1>
        <p className="text-sm text-muted-foreground">
          Alta: {new Date(company.created_at).toLocaleDateString("es-AR")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos de la empresa</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <InfoRow label="Nombre" value={company.name} />
            <InfoRow label="Nombre de fantasía" value={company.trade_name} />
            <InfoRow label="Email" value={company.email} />
            <InfoRow label="Teléfono" value={company.phone} />
            <InfoRow label="Administrador principal" value={owner?.full_name} />
            <InfoRow label="Teléfono del administrador" value={owner?.phone} />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Suscripción</CardTitle>
          {displayStatus && <SubscriptionStatusBadge status={displayStatus} />}
        </CardHeader>
        <CardContent>
          {subscription ? (
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <InfoRow
                label="Estado (cargado manualmente)"
                value={SUBSCRIPTION_STATUS_LABELS[subscription.status as SubscriptionStatus]}
              />
              <InfoRow
                label="Inicio del período actual"
                value={formatDateTime(subscription.current_period_start)}
              />
              <InfoRow label="Vencimiento" value={formatDateTime(subscription.current_period_end)} />
              <InfoRow label="Fin de la prueba" value={formatDateTime(subscription.trial_ends_at)} />
              <InfoRow label="Período de gracia" value={`${subscription.grace_period_days} días`} />
              <InfoRow label="Suspendida el" value={formatDateTime(subscription.suspended_at)} />
              <InfoRow label="Cancelada el" value={formatDateTime(subscription.cancelled_at)} />
              <InfoRow label="Última modificación" value={formatDateTime(subscription.updated_at)} />
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Esta empresa no tiene una suscripción registrada.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Acciones</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <ActivateSubscriptionDialog
            companyId={company.id}
            trigger={<Button type="button">Activar</Button>}
          />
          <RestartTrialDialog
            companyId={company.id}
            trigger={
              <Button type="button" variant="secondary">
                Iniciar / reiniciar prueba
              </Button>
            }
          />
          <ChangePeriodEndDialog
            companyId={company.id}
            currentPeriodEnd={subscription?.current_period_end ?? null}
            trigger={
              <Button type="button" variant="secondary">
                Cambiar vencimiento
              </Button>
            }
          />
          <ChangeStatusDialog
            companyId={company.id}
            currentStatus={(subscription?.status as SubscriptionStatus) ?? "TRIAL"}
            trigger={
              <Button type="button" variant="secondary">
                Cambiar estado
              </Button>
            }
          />
          <SuspendSubscriptionDialog
            companyId={company.id}
            trigger={
              <Button type="button" variant="destructive">
                Suspender cuenta
              </Button>
            }
          />
          <CancelSubscriptionDialog
            companyId={company.id}
            trigger={
              <Button type="button" variant="destructive">
                Cancelar suscripción
              </Button>
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial</CardTitle>
        </CardHeader>
        <CardContent>
          {events && events.length > 0 ? (
            <ul className="divide-y">
              {events.map((event) => (
                <li key={event.id} className="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {SUBSCRIPTION_EVENT_ACTION_LABELS[event.action] ?? event.action}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(event.created_at)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">
                      {event.previous_status
                        ? (SUBSCRIPTION_STATUS_LABELS[event.previous_status as SubscriptionStatus] ??
                          event.previous_status)
                        : "—"}
                    </Badge>
                    <span className="text-muted-foreground">→</span>
                    <Badge variant="outline">
                      {event.new_status
                        ? (SUBSCRIPTION_STATUS_LABELS[event.new_status as SubscriptionStatus] ?? event.new_status)
                        : "—"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {event.changed_by_email ?? "Administrador desconocido"}
                    {event.reason ? ` — ${event.reason}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Todavía no hay cambios registrados para esta empresa.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
