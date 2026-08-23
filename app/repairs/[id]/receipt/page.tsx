import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/repairs/print-button";
import { enforceSubscriptionAccessForCompany } from "@/lib/subscription-access";
import { formatARS } from "@/lib/money";
import { DELIVERY_TYPE_LABELS, PAYMENT_METHOD_LABELS, type DeliveryType, type PaymentMethod } from "@/types/domain";

function Row({ label, value, full }: { label: string; value?: string | null; full?: boolean }) {
  if (!value) return null;
  return (
    <div className={full ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Comprobante de entrega (sección 21): se emite recién cuando existe una
// fila en `deliveries` (registrada al retirar el equipo). Distinto del
// ticket de ingreso (/repairs/[id]/ticket, Fase 4) — acá sí van los totales,
// el saldo y el espacio de firma, y nunca la ganancia/costo interno.
export default async function RepairReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: repair } = await supabase
    .from("repairs")
    .select("*, customers(full_name, dni, phone), equipment_categories(name)")
    .eq("id", id)
    .maybeSingle();

  if (!repair) {
    notFound();
  }

  await enforceSubscriptionAccessForCompany(repair.company_id);

  const { data: delivery } = await supabase.from("deliveries").select("*").eq("repair_id", id).maybeSingle();

  if (!delivery) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p className="text-sm text-muted-foreground">
          Este comprobante está disponible una vez que se registra la entrega del equipo.
        </p>
      </div>
    );
  }

  const [{ data: company }, { data: items }, { data: payments }] = await Promise.all([
    supabase.from("companies").select("*").eq("id", repair.company_id).single(),
    supabase.from("repair_items").select("item_type, description, quantity").eq("repair_id", id).order("created_at"),
    supabase.from("payments").select("payment_method").eq("repair_id", id),
  ]);

  const parts = (items ?? []).filter((item) => item.item_type === "part");
  const labor = (items ?? []).filter((item) => item.item_type !== "part");
  const paymentMethods = Array.from(new Set((payments ?? []).map((payment) => payment.payment_method as PaymentMethod)));

  return (
    <div className="mx-auto max-w-2xl p-6 print:p-0">
      <PrintButton />

      <div className="space-y-6 rounded-lg border p-8 text-sm print:border-0 print:p-0 print:text-black">
        <header className="flex items-start justify-between border-b pb-4">
          <div>
            <h1 className="text-xl font-semibold">{company?.trade_name || company?.name}</h1>
            {company?.address && <p className="text-muted-foreground">{company.address}</p>}
            {company?.phone && <p className="text-muted-foreground">Tel: {company.phone}</p>}
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{repair.order_number}</p>
            <p className="text-muted-foreground">
              Entrega: {new Date(delivery.delivered_at).toLocaleDateString("es-AR")}
            </p>
          </div>
        </header>

        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Cliente</h2>
          <p className="font-medium">{repair.customers?.full_name}</p>
          <p className="text-muted-foreground">
            {repair.customers?.phone}
            {repair.customers?.dni ? ` · DNI ${repair.customers.dni}` : ""}
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Equipo</h2>
          <dl className="grid grid-cols-2 gap-3">
            <Row label="Categoría" value={repair.equipment_categories?.name ?? repair.equipment_type_manual} />
            <Row label="Marca" value={repair.brand} />
            <Row label="Modelo" value={repair.model} />
            <Row label="N° de serie" value={repair.serial_number} />
          </dl>
        </section>

        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Falla declarada
          </h2>
          <p>{repair.declared_fault}</p>
        </section>

        {labor.length > 0 && (
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Trabajo realizado
            </h2>
            <ul className="list-inside list-disc space-y-0.5">
              {labor.map((item, index) => (
                <li key={index}>
                  {item.description}
                  {item.quantity > 1 ? ` (x${item.quantity})` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        {parts.length > 0 && (
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Repuestos utilizados
            </h2>
            <ul className="list-inside list-disc space-y-0.5">
              {parts.map((item, index) => (
                <li key={index}>
                  {item.description}
                  {item.quantity > 1 ? ` (x${item.quantity})` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="grid grid-cols-2 gap-y-1 border-t pt-4">
          <span className="text-muted-foreground">Total de la reparación</span>
          <span className="text-right">{formatARS(delivery.total_amount)}</span>
          <span className="text-muted-foreground">Total abonado</span>
          <span className="text-right">{formatARS(delivery.total_paid)}</span>
          <span className="font-medium">Saldo</span>
          <span className="text-right font-medium">{formatARS(delivery.balance)}</span>
        </section>

        <dl className="grid grid-cols-2 gap-3">
          <Row
            label="Método de pago"
            value={paymentMethods.length > 0 ? paymentMethods.map((method) => PAYMENT_METHOD_LABELS[method]).join(", ") : "—"}
          />
          <Row label="Tipo de entrega" value={DELIVERY_TYPE_LABELS[delivery.delivery_type as DeliveryType]} />
        </dl>

        {delivery.notes && (
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Observaciones
            </h2>
            <p>{delivery.notes}</p>
          </section>
        )}

        <section className="pt-12">
          <div className="border-t border-dashed pt-2 text-center text-xs text-muted-foreground">
            Firma del cliente
          </div>
        </section>
      </div>
    </div>
  );
}
