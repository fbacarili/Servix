"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteSupplier } from "@/lib/actions/suppliers";
import { Button } from "@/components/ui/button";

export function DeleteSupplierButton({ supplierId, supplierName }: { supplierId: string; supplierName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={pending}
      onClick={() => {
        if (window.confirm(`¿Eliminar el proveedor "${supplierName}"?`)) {
          startTransition(() => deleteSupplier(supplierId));
        }
      }}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
