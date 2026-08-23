"use client";

import { useActionState, useState } from "react";
import { restartTrial } from "@/lib/actions/admin-subscriptions";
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

export function RestartTrialDialog({ companyId, trigger }: { companyId: string; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(restartTrial, null);

  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state?.success) setOpen(false);
  }

  const defaultTrialEnd = new Date();
  defaultTrialEnd.setDate(defaultTrialEnd.getDate() + 14);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Iniciar / reiniciar período de prueba</DialogTitle>
            <DialogDescription>La empresa pasa a estado Prueba hasta la fecha que definas.</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="companyId" value={companyId} />

          <div className="space-y-2">
            <Label htmlFor="trialEndsAt">Fin de la prueba</Label>
            <Input
              id="trialEndsAt"
              name="trialEndsAt"
              type="date"
              defaultValue={defaultTrialEnd.toISOString().slice(0, 10)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="trialReason">Observación (opcional)</Label>
            <Textarea id="trialReason" name="reason" rows={2} />
          </div>

          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : "Iniciar prueba"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
