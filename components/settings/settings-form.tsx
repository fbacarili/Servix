"use client";

import { useActionState } from "react";
import { updateCompanySettings } from "@/lib/actions/company";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Database } from "@/types/database";

export function SettingsForm({ company }: { company: Database["public"]["Tables"]["companies"]["Row"] }) {
  const [state, formAction, pending] = useActionState(updateCompanySettings, null);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre comercial</Label>
          <Input id="name" name="name" defaultValue={company.name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tradeName">Nombre de fantasía</Label>
          <Input id="tradeName" name="tradeName" defaultValue={company.trade_name ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input id="phone" name="phone" defaultValue={company.phone ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="whatsapp">WhatsApp</Label>
          <Input id="whatsapp" name="whatsapp" defaultValue={company.whatsapp ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={company.email ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="businessHours">Horarios</Label>
          <Input id="businessHours" name="businessHours" defaultValue={company.business_hours ?? ""} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Dirección</Label>
        <Input id="address" name="address" defaultValue={company.address ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="receiptFooterText">Texto adicional para el comprobante</Label>
        <Textarea
          id="receiptFooterText"
          name="receiptFooterText"
          defaultValue={company.receipt_footer_text ?? ""}
          rows={3}
        />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.success && <p className="text-sm text-emerald-400">{state.success}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
