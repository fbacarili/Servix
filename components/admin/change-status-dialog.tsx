"use client";

import { useActionState, useState } from "react";
import { changeSubscriptionStatus } from "@/lib/actions/admin-subscriptions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SUBSCRIPTION_STATUS_LABELS, type SubscriptionStatus } from "@/types/domain";

export function ChangeStatusDialog({
  companyId,
  currentStatus,
  trigger,
}: {
  companyId: string;
  currentStatus: SubscriptionStatus;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(changeSubscriptionStatus, null);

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
            <DialogTitle>Cambiar estado</DialogTitle>
            <DialogDescription>
              Para uso puntual (por ejemplo, marcar vencida manualmente). Preferí las acciones específicas
              (Activar/Suspender/Cancelar) cuando apliquen.
            </DialogDescription>
          </DialogHeader>

          <input type="hidden" name="companyId" value={companyId} />

          <div className="space-y-2">
            <Label htmlFor="newStatus">Nuevo estado</Label>
            <Select name="newStatus" defaultValue={currentStatus}>
              <SelectTrigger id="newStatus" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(SUBSCRIPTION_STATUS_LABELS) as [SubscriptionStatus, string][]).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="statusReason">Motivo (opcional)</Label>
            <Textarea id="statusReason" name="reason" rows={2} />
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
