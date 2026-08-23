"use client";

import { useActionState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { uploadCompanyLogo, removeCompanyLogo } from "@/lib/actions/company-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LogoForm({ logoUrl }: { logoUrl: string | null }) {
  const [state, formAction, pending] = useActionState(uploadCompanyLogo, null);
  const [removing, startRemoveTransition] = useTransition();

  return (
    <div className="space-y-4">
      {logoUrl && (
        <div className="flex items-center gap-3">
          <div className="flex size-16 items-center justify-center overflow-hidden rounded-md border bg-white">
            {/* Logo con dimensiones propias, imposibles de conocer de antemano
                — object-contain lo encaja en la caja fija sin deformarlo. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="Logo actual" className="size-full object-contain" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={removing}
            onClick={() => {
              if (window.confirm("¿Quitar el logo actual?")) {
                startRemoveTransition(() => removeCompanyLogo());
              }
            }}
          >
            <Trash2 className="size-4" />
            {removing ? "Quitando..." : "Quitar logo"}
          </Button>
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="logo">{logoUrl ? "Reemplazar logo" : "Subir logo"}</Label>
          <Input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" required />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Subiendo..." : "Subir"}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">PNG, JPG, WEBP o SVG. Hasta 2 MB.</p>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.success && <p className="text-sm text-emerald-400">{state.success}</p>}
    </div>
  );
}
