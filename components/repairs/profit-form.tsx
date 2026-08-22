"use client";

import { useActionState } from "react";
import { updateRepairProfit } from "@/lib/actions/repair-items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfitForm({ repairId, profitAmount }: { repairId: string; profitAmount: number }) {
  const [state, formAction, pending] = useActionState(updateRepairProfit, null);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="repairId" value={repairId} />
      <div className="space-y-2">
        <Label htmlFor="profitAmount">Ganancia</Label>
        <Input
          id="profitAmount"
          name="profitAmount"
          type="number"
          step="0.01"
          min="0"
          defaultValue={profitAmount}
          className="w-40"
        />
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Guardando..." : "Guardar"}
      </Button>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
