"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteRepairItem } from "@/lib/actions/repair-items";
import { Button } from "@/components/ui/button";

export function DeleteItemButton({ itemId, repairId }: { itemId: string; repairId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={pending}
      onClick={() => {
        if (window.confirm("¿Eliminar este concepto del presupuesto?")) {
          startTransition(() => deleteRepairItem(itemId, repairId));
        }
      }}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
