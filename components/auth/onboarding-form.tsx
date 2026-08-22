"use client";

import { useActionState } from "react";
import { completeOnboarding } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function OnboardingForm({
  defaultCompanyName,
  defaultFullName,
}: {
  defaultCompanyName: string;
  defaultFullName: string;
}) {
  const [state, formAction, pending] = useActionState(completeOnboarding, null);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="companyName">Nombre de tu servicio técnico</Label>
        <Input id="companyName" name="companyName" defaultValue={defaultCompanyName} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fullName">Tu nombre completo</Label>
        <Input id="fullName" name="fullName" defaultValue={defaultFullName} required />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creando empresa..." : "Finalizar registro"}
      </Button>
    </form>
  );
}
