"use client";

import { useActionState, useState } from "react";
import { suspendSubscription } from "@/lib/actions/admin-subscriptions";
import { Button } from "@/components/ui/button";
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

export function SuspendSubscriptionDialog({ companyId, trigger }: { companyId: string; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(suspendSubscription, null);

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
            <DialogTitle>Suspender cuenta</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que querés suspender esta cuenta? El comercio perderá el acceso a SERVIX, pero sus
              datos permanecerán almacenados.
            </DialogDescription>
          </DialogHeader>

          <input type="hidden" name="companyId" value={companyId} />

          <div className="space-y-2">
            <Label htmlFor="suspendReason">Motivo</Label>
            <Textarea id="suspendReason" name="reason" rows={2} placeholder="Ej: falta de pago" />
          </div>

          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Suspendiendo..." : "Suspender cuenta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
