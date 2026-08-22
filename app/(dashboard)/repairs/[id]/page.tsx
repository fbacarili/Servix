import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/repairs/status-badge";
import { StatusActionButton } from "@/components/repairs/status-action-button";
import { BudgetSection } from "@/components/repairs/budget-section";
import { PaymentsSection } from "@/components/repairs/payments-section";
import { WhatsAppButton } from "@/components/repairs/whatsapp-button";
import { DeliveryDialog } from "@/components/repairs/delivery-dialog";
import {
  REPAIR_STATUS_LABELS,
  REPAIR_STATUS_TRANSITIONS,
  TERMINAL_REPAIR_STATUSES,
  type DeliveryType,
  type RepairStatus,
} from "@/types/domain";
import { formatARS } from "@/lib/money";
import { getWhatsAppTemplates, renderWhatsAppTemplate, type WhatsAppTemplateKey } from "@/lib/whatsapp";
import { getDeviceLabel } from "@/lib/repair-display";

const STATUS_WHATSAPP_ACTION: Partial<Record<RepairStatus, { key: WhatsAppTemplateKey; label: string }>> = {
  presupuesto: { key: "budget", label: "Enviar presupuesto por WhatsApp" },
  reparado: { key: "ready", label: "Avisar que está listo" },
  sin_reparacion: { key: "not_repaired", label: "Avisar que no tiene reparación" },
};

const DELIVERY_TARGETS: Partial<Record<RepairStatus, { deliveryType: DeliveryType; label: string }>> = {
  retirado_y_reparado: { deliveryType: "retirado_reparado", label: "Registrar retiro y reparado" },
  retirado_sin_reparacion: { deliveryType: "retirado_sin_reparacion", label: "Registrar retiro sin reparación" },
};

function InfoRow({ label, value, className }: { label: string; value?: string | null; className?: string }) {
  if (!value) return null;
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default async function RepairDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: repair } = await supabase
    .from("repairs")
    .select("*, customers(full_name, dni, phone), equipment_categories(name, slug)")
    .eq("id", id)
    .maybeSingle();

  if (!repair) {
    notFound();
  }

  const { data: history } = await supabase
    .from("repair_status_history")
    .select("previous_status, new_status, changed_at")
    .eq("repair_id", id)
    .order("changed_at", { ascending: true });

  const { data: company } = await supabase
    .from("companies")
    .select("name, trade_name, whatsapp_templates")
    .eq("id", repair.company_id)
    .single();

  const status = repair.status as RepairStatus;
  const nextStatuses = REPAIR_STATUS_TRANSITIONS[status];

  const whatsappAction = STATUS_WHATSAPP_ACTION[status];
  const customerPhone = repair.customers?.phone;
  let whatsappMessage: string | null = null;

  if (whatsappAction && customerPhone) {
    const templates = getWhatsAppTemplates(company?.whatsapp_templates as Record<string, unknown> | null);
    const deviceLabel = getDeviceLabel({
      brand: repair.brand,
      model: repair.model,
      categoryName: repair.equipment_categories?.name,
      equipmentTypeManual: repair.equipment_type_manual,
    });

    let workDescription = repair.declared_fault ?? "";
    if (whatsappAction.key === "budget") {
      const { data: laborItems } = await supabase
        .from("repair_items")
        .select("description")
        .eq("repair_id", id)
        .eq("item_type", "labor")
        .order("created_at");

      const laborDescription = (laborItems ?? []).map((item) => item.description).join(", ");
      workDescription = laborDescription || (repair.declared_fault ?? "");
    }

    whatsappMessage = renderWhatsAppTemplate(templates[whatsappAction.key], {
      cliente: repair.customers?.full_name ?? "",
      empresa: company?.trade_name || company?.name || "",
      equipo: deviceLabel,
      orden: repair.order_number ?? "",
      total: formatARS(repair.total_amount),
      trabajo: workDescription,
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{repair.order_number}</h1>
          <p className="text-sm text-muted-foreground">
            Ingresado el {new Date(repair.entry_date).toLocaleDateString("es-AR")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
          <Button asChild variant="outline" size="sm">
            <Link href={`/repairs/${repair.id}/ticket`} target="_blank">
              <Printer className="size-4" />
              Ticket de ingreso
            </Link>
          </Button>
          {TERMINAL_REPAIR_STATUSES.includes(status) && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/repairs/${repair.id}/receipt`} target="_blank">
                <Printer className="size-4" />
                Comprobante de entrega
              </Link>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cliente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="font-medium">{repair.customers?.full_name}</p>
          <p className="text-muted-foreground">
            {repair.customers?.phone}
            {repair.customers?.dni ? ` · DNI ${repair.customers.dni}` : ""}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Equipo</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <InfoRow label="Categoría" value={repair.equipment_categories?.name ?? repair.equipment_type_manual} />
            <InfoRow label="Marca" value={repair.brand} />
            <InfoRow label="Modelo" value={repair.model} />
            <InfoRow label="Número de serie" value={repair.serial_number} />
            <InfoRow label="Contraseña / patrón" value={repair.password_pattern} />
            <InfoRow label="Accesorios" value={repair.accessories} />
            <InfoRow label="Estado físico" value={repair.physical_condition} className="sm:col-span-2" />
            <InfoRow label="Falla declarada" value={repair.declared_fault} className="sm:col-span-2" />
            <InfoRow label="Observaciones" value={repair.observations} className="sm:col-span-2" />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Presupuesto</CardTitle>
        </CardHeader>
        <CardContent>
          <BudgetSection
            repairId={repair.id}
            companyId={repair.company_id}
            profitAmount={repair.profit_amount}
            totalAmount={repair.total_amount}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pagos</CardTitle>
        </CardHeader>
        <CardContent>
          <PaymentsSection
            repairId={repair.id}
            totalAmount={repair.total_amount}
            totalPaid={repair.total_paid}
            balance={repair.balance ?? 0}
          />
        </CardContent>
      </Card>

      {(nextStatuses.length > 0 || whatsappMessage) && (
        <Card>
          <CardHeader>
            <CardTitle>Acciones</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {nextStatuses.map((next) => {
              const delivery = DELIVERY_TARGETS[next];
              if (delivery) {
                return (
                  <DeliveryDialog
                    key={next}
                    repairId={repair.id}
                    deliveryType={delivery.deliveryType}
                    label={delivery.label}
                    totalAmount={repair.total_amount}
                    totalPaid={repair.total_paid}
                    balance={repair.balance ?? 0}
                    trigger={<Button type="button">{delivery.label}</Button>}
                  />
                );
              }
              return <StatusActionButton key={next} repairId={repair.id} currentStatus={status} targetStatus={next} />;
            })}
            {whatsappMessage && customerPhone && (
              <WhatsAppButton phone={customerPhone} message={whatsappMessage} label={whatsappAction!.label} />
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historial de estados</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {history?.map((entry, index) => (
            <div key={index} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
              <span>
                {entry.previous_status
                  ? `${REPAIR_STATUS_LABELS[entry.previous_status as RepairStatus]} → `
                  : ""}
                {REPAIR_STATUS_LABELS[entry.new_status as RepairStatus]}
              </span>
              <span className="text-muted-foreground">{new Date(entry.changed_at).toLocaleString("es-AR")}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
