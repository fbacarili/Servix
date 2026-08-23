"use client";

import { useActionState, useState } from "react";
import { activateSubscription } from "@/lib/actions/admin-subscriptions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ActivateSubscriptionDialog({ companyId, trigger }: { companyId: string; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(activateSubscription, null);

  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state?.success) setOpen(false);
  }

  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Activar suscripción</DialogTitle>
            <DialogDescription>Define el período de acceso de la empresa a SERVIX.</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="companyId" value={companyId} />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="periodStart">Inicio</Label>
              <Input id="periodStart" name="periodStart" type="date" defaultValue={today} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="periodEnd">Vencimiento</Label>
              <Input
                id="periodEnd"
                name="periodEnd"
                type="date"
                defaultValue={nextMonth.toISOString().slice(0, 10)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="activateReason">Observación (opcional)</Label>
            <Textarea id="activateReason" name="reason" rows={2} />
          </div>

          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Activando..." : "Activar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
