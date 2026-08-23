import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/repairs/print-button";
import { enforceSubscriptionAccessForCompany } from "@/lib/subscription-access";

function Row({ label, value, full }: { label: string; value?: string | null; full?: boolean }) {
  if (!value) return null;
  return (
    <div className={full ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Ticket de ingreso: se entrega al cliente al dejar el equipo (impreso o como
// PDF vía window.print) para que pueda identificar y reclamar su reparación.
// Distinto del comprobante de entrega (Fase 7), que se emite al retirar el
// equipo e incluye totales pagados/saldo — acá el presupuesto puede no
// existir todavía.
export default async function RepairTicketPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { data: company } = await supabase.from("companies").select("*").eq("id", repair.company_id).single();

  return (
    <div className="mx-auto max-w-2xl p-6 print:p-0">
      <PrintButton />

      <div className="space-y-6 rounded-lg border p-8 text-sm print:border-0 print:p-0 print:text-black">
        <header className="flex items-start justify-between border-b pb-4">
          <div>
            <h1 className="text-xl font-semibold">{company?.trade_name || company?.name}</h1>
            {company?.address && <p className="text-muted-foreground">{company.address}</p>}
            {company?.phone && <p className="text-muted-foreground">Tel: {company.phone}</p>}
            {company?.whatsapp && <p className="text-muted-foreground">WhatsApp: {company.whatsapp}</p>}
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{repair.order_number}</p>
            <p className="text-muted-foreground">{new Date(repair.entry_date).toLocaleDateString("es-AR")}</p>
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
            <Row label="Accesorios" value={repair.accessories} full />
            <Row label="Estado físico" value={repair.physical_condition} full />
          </dl>
        </section>

        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Falla declarada
          </h2>
          <p>{repair.declared_fault}</p>
        </section>

        <p className="border-t pt-4 text-xs text-muted-foreground">
          Conserve este comprobante — es necesario para retirar su equipo.
          {company?.receipt_footer_text ? ` ${company.receipt_footer_text}` : ""}
        </p>
      </div>
    </div>
  );
}
