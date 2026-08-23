import type { Database } from "@/types/database";

type Company = Database["public"]["Tables"]["companies"]["Row"];

// Encabezado compartido por el ticket de ingreso y el comprobante de
// entrega. El logo es de tamaño/proporción arbitraria (lo carga cada
// empresa desde Configuración) — la caja fija + object-contain lo encajan
// sin deformarlo, sea horizontal, vertical o cuadrado.
export function PrintHeader({ company, right }: { company: Company | null; right: React.ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 border-b pb-4">
      <div className="flex items-start gap-3">
        {company?.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={company.logo_url}
            alt=""
            className="h-14 w-14 shrink-0 rounded object-contain print:h-16 print:w-16"
          />
        )}
        <div>
          <h1 className="text-xl font-semibold print:text-2xl">{company?.trade_name || company?.name}</h1>
          {company?.address && <p className="text-muted-foreground">{company.address}</p>}
          {company?.phone && <p className="text-muted-foreground">Tel: {company.phone}</p>}
          {company?.whatsapp && <p className="text-muted-foreground">WhatsApp: {company.whatsapp}</p>}
        </div>
      </div>
      <div className="shrink-0 text-right">{right}</div>
    </header>
  );
}
