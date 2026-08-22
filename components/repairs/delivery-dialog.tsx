"use client";

import { useActionState, useState } from "react";
import { deliverRepair } from "@/lib/actions/deliveries";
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
import { formatARS } from "@/lib/money";
import type { DeliveryType } from "@/types/domain";

export function DeliveryDialog({
  repairId,
  deliveryType,
  label,
  totalAmount,
  totalPaid,
  balance,
  trigger,
}: {
  repairId: string;
  deliveryType: DeliveryType;
  label: string;
  totalAmount: number;
  totalPaid: number;
  balance: number;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(deliverRepair, null);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>Se registra la entrega y el comprobante queda disponible para imprimir.</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="repairId" value={repairId} />
          <input type="hidden" name="deliveryType" value={deliveryType} />

          <div className="space-y-1 rounded-md bg-muted p-3 text-sm">
            <p>Total: {formatARS(totalAmount)}</p>
            <p>Abonado: {formatARS(totalPaid)}</p>
            <p className="font-medium">
              {balance > 0
                ? `Saldo pendiente: ${formatARS(balance)}`
                : balance < 0
                  ? `Saldo a favor: ${formatARS(Math.abs(balance))}`
                  : "Saldo: $0"}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="deliveredAt">Fecha de entrega</Label>
            <Input id="deliveredAt" name="deliveredAt" type="date" defaultValue={today} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observaciones</Label>
            <Textarea id="notes" name="notes" rows={2} />
          </div>

          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Registrando..." : "Confirmar entrega"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
