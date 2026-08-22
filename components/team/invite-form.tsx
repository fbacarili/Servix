"use client";

import { useActionState } from "react";
import { inviteTechnician } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteForm() {
  const [state, formAction, pending] = useActionState(inviteTechnician, null);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-2">
        <Label htmlFor="email">Email del técnico</Label>
        <Input id="email" name="email" type="email" required placeholder="tecnico@ejemplo.com" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando..." : "Invitar"}
      </Button>
      {state?.error && <p className="text-sm text-destructive sm:ml-2">{state.error}</p>}
      {state?.success && <p className="text-sm text-emerald-400 sm:ml-2">{state.success}</p>}
    </form>
  );
}
