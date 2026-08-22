"use client";

import { useActionState, useState } from "react";
import { upsertSupplier } from "@/lib/actions/suppliers";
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

type Supplier = { id: string; name: string; contact_phone: string | null; notes: string | null };

export function SupplierDialog({ supplier, trigger }: { supplier?: Supplier; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(upsertSupplier, null);

  // Cierra el diálogo cuando la acción termina en éxito. Se ajusta durante el
  // render (comparando contra el estado anterior) en vez de en un efecto,
  // siguiendo el patrón de React para "adjusting state when a value changes".
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state?.success) {
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{supplier ? "Editar proveedor" : "Nuevo proveedor"}</DialogTitle>
            <DialogDescription>Datos de contacto del proveedor de repuestos.</DialogDescription>
          </DialogHeader>

          {supplier && <input type="hidden" name="id" value={supplier.id} />}

          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" name="name" defaultValue={supplier?.name} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactPhone">Teléfono / contacto</Label>
            <Input id="contactPhone" name="contactPhone" defaultValue={supplier?.contact_phone ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Observaciones</Label>
            <Textarea id="notes" name="notes" defaultValue={supplier?.notes ?? ""} rows={2} />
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
