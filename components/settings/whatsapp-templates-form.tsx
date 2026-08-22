"use client";

import { useActionState } from "react";
import { updateWhatsAppTemplates } from "@/lib/actions/company";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WHATSAPP_TEMPLATE_LABELS, WHATSAPP_PLACEHOLDER_HELP, type WhatsAppTemplateKey } from "@/lib/whatsapp";

export function WhatsAppTemplatesForm({ templates }: { templates: Record<WhatsAppTemplateKey, string> }) {
  const [state, formAction, pending] = useActionState(updateWhatsAppTemplates, null);

  return (
    <form action={formAction} className="space-y-4">
      <p className="text-sm text-muted-foreground">{WHATSAPP_PLACEHOLDER_HELP}</p>

      {(Object.entries(WHATSAPP_TEMPLATE_LABELS) as [WhatsAppTemplateKey, string][]).map(([key, label]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={key}>{label}</Label>
          <Textarea id={key} name={key} defaultValue={templates[key]} rows={3} required />
        </div>
      ))}

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.success && <p className="text-sm text-emerald-400">{state.success}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : "Guardar mensajes"}
      </Button>
    </form>
  );
}
