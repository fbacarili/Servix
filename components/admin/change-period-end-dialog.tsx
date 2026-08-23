"use client";

import { useActionState, useState } from "react";
import { changePeriodEnd } from "@/lib/actions/admin-subscriptions";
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

export function ChangePeriodEndDialog({
  companyId,
  currentPeriodEnd,
  trigger,
}: {
  companyId: string;
  currentPeriodEnd: string | null;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(changePeriodEnd, null);

  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state?.success) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cambiar fecha de vencimiento</DialogTitle>
            <DialogDescription>No modifica el estado actual, solo el vencimiento.</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="companyId" value={companyId} />

          <div className="space-y-2">
            <Label htmlFor="newPeriodEnd">Nueva fecha de vencimiento</Label>
            <Input
              id="newPeriodEnd"
              name="newPeriodEnd"
              type="date"
              defaultValue={currentPeriodEnd ? currentPeriodEnd.slice(0, 10) : undefined}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="periodEndReason">Observación (opcional)</Label>
            <Textarea id="periodEndReason" name="reason" rows={2} />
          </div>

          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
