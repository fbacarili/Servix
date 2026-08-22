"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <div className="mb-4 flex justify-end print:hidden">
      <Button type="button" onClick={() => window.print()}>
        <Printer className="size-4" />
        Imprimir / Descargar PDF
      </Button>
    </div>
  );
}
