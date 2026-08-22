// Integración simple con WhatsApp vía enlaces wa.me con mensaje prearmado
// (sección 18 del brief): sin API oficial, sin envío automático. El botón
// abre WhatsApp con el texto ya escrito y el usuario lo revisa/edita ahí
// antes de mandarlo — no hace falta un editor propio en la app.

export type WhatsAppTemplateKey = "budget" | "ready" | "not_repaired";

export const WHATSAPP_TEMPLATE_LABELS: Record<WhatsAppTemplateKey, string> = {
  budget: "Presupuesto enviado",
  ready: "Equipo listo para retirar",
  not_repaired: "Equipo sin reparación",
};

export const DEFAULT_WHATSAPP_TEMPLATES: Record<WhatsAppTemplateKey, string> = {
  budget:
    "Hola {cliente}, te contactamos de {empresa}. El presupuesto para reparar tu {equipo} es de {total}. Trabajo a realizar: {trabajo}. Quedamos a la espera de tu confirmación para realizar la reparación.",
  ready: "Hola {cliente}, tu {equipo} ya está listo para retirar en {empresa}.",
  not_repaired: "Hola {cliente}, lamentablemente tu {equipo} no tiene reparación. Podés retirarlo en {empresa}.",
};

export const WHATSAPP_PLACEHOLDER_HELP =
  "Variables disponibles: {cliente}, {empresa}, {equipo}, {orden}, {total}, {trabajo} (mano de obra cargada en el presupuesto)";

export function getWhatsAppTemplates(
  stored: Record<string, unknown> | null | undefined,
): Record<WhatsAppTemplateKey, string> {
  const result = { ...DEFAULT_WHATSAPP_TEMPLATES };
  if (stored) {
    for (const key of Object.keys(result) as WhatsAppTemplateKey[]) {
      const value = stored[key];
      if (typeof value === "string" && value.trim()) {
        result[key] = value;
      }
    }
  }
  return result;
}

export function renderWhatsAppTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

// wa.me exige solo dígitos, con código de país incluido. Los teléfonos se
// cargan como texto libre (sección 6), así que esto es una heurística para
// Argentina, no una validación estricta — el usuario siempre puede corregir
// el destinatario dentro de WhatsApp antes de enviar.
export function formatWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("54")) {
    return digits;
  }
  if (digits.length === 10) {
    return `549${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${formatWhatsAppPhone(phone)}?text=${encodeURIComponent(message)}`;
}
