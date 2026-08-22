"use client";

import { useActionState, useState } from "react";
import { upsertRepairItem } from "@/lib/actions/repair-items";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { REPAIR_ITEM_TYPE_LABELS, type RepairItemType } from "@/types/domain";

type Supplier = { id: string; name: string };
type RepairItem = {
  id: string;
  item_type: string;
  description: string;
  quantity: number;
  cost_amount: number;
  charged_amount: number;
  supplier_id: string | null;
};

export function BudgetItemDialog({
  repairId,
  suppliers,
  item,
  trigger,
}: {
  repairId: string;
  suppliers: Supplier[];
  item?: RepairItem;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [itemType, setItemType] = useState<RepairItemType>((item?.item_type as RepairItemType) ?? "part");
  const [state, formAction, pending] = useActionState(upsertRepairItem, null);

  // Ambos ajustes se resuelven durante el render (comparando contra el valor
  // anterior) en vez de en un efecto, siguiendo el patrón de React para
  // "adjusting state when a value changes" — evita el render en cascada que
  // produciría un useEffect con setState síncrono.
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state?.success) {
      setOpen(false);
    }
  }

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setItemType((item?.item_type as RepairItemType) ?? "part");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{item ? "Editar concepto" : "Agregar concepto"}</DialogTitle>
            <DialogDescription>Repuesto, mano de obra u otro concepto del presupuesto.</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="repairId" value={repairId} />
          {item && <input type="hidden" name="id" value={item.id} />}

          <div className="space-y-2">
            <Label htmlFor="itemType">Tipo</Label>
            <Select name="itemType" value={itemType} onValueChange={(value) => setItemType(value as RepairItemType)}>
              <SelectTrigger id="itemType" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(REPAIR_ITEM_TYPE_LABELS) as [RepairItemType, string][]).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Input id="description" name="description" defaultValue={item?.description} required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="quantity">Cantidad</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="1"
                min="1"
                defaultValue={item?.quantity ?? 1}
                required
              />
            </div>
            {itemType === "part" ? (
              <div className="space-y-2">
                <Label htmlFor="costAmount">Costo</Label>
                <Input
                  id="costAmount"
                  name="costAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={item?.cost_amount ?? 0}
                  required
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="chargedAmount">Importe cobrado</Label>
                <Input
                  id="chargedAmount"
                  name="chargedAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={item?.charged_amount ?? 0}
                  required
                />
              </div>
            )}
          </div>

          {itemType === "part" && (
            <div className="space-y-2">
              <Label htmlFor="supplierId">Proveedor</Label>
              <Select name="supplierId" defaultValue={item?.supplier_id ?? undefined}>
                <SelectTrigger id="supplierId" className="w-full">
                  <SelectValue placeholder="Sin proveedor" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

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
