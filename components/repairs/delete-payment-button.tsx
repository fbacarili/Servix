"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deletePayment } from "@/lib/actions/payments";
import { Button } from "@/components/ui/button";

export function DeletePaymentButton({ paymentId, repairId }: { paymentId: string; repairId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={pending}
      onClick={() => {
        if (window.confirm("¿Eliminar este pago?")) {
          startTransition(() => deletePayment(paymentId, repairId));
        }
      }}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
