"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateRepairStatus } from "@/lib/actions/repairs";
import { Button } from "@/components/ui/button";
import { REPAIR_STATUS_LABELS, type RepairStatus } from "@/types/domain";

const CONFIRM_STATUSES: RepairStatus[] = [
  "rechazado",
  "sin_reparacion",
  "retirado_sin_reparacion",
  "retirado_y_reparado",
];

const ACTION_LABELS: Partial<Record<RepairStatus, string>> = {
  presupuesto: "Pasar a presupuesto",
  aceptado: "Marcar presupuesto aceptado",
  rechazado: "Marcar presupuesto rechazado",
  reparado: "Marcar como reparado",
  sin_reparacion: "Marcar sin reparación",
  retirado_sin_reparacion: "Registrar retiro sin reparación",
  retirado_y_reparado: "Registrar retiro y reparado",
};

export function StatusActionButton({
  repairId,
  currentStatus,
  targetStatus,
}: {
  repairId: string;
  currentStatus: RepairStatus;
  targetStatus: RepairStatus;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const label = ACTION_LABELS[targetStatus] ?? `Marcar como ${REPAIR_STATUS_LABELS[targetStatus]}`;
  const isDestructive = targetStatus === "rechazado" || targetStatus === "sin_reparacion";

  const handleClick = () => {
    if (
      CONFIRM_STATUSES.includes(targetStatus) &&
      !window.confirm(`¿Confirmás cambiar el estado a "${REPAIR_STATUS_LABELS[targetStatus]}"?`)
    ) {
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        await updateRepairStatus(repairId, currentStatus, targetStatus);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo actualizar el estado.");
      }
    });
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant={isDestructive ? "destructive" : "default"}
        disabled={pending}
        onClick={handleClick}
      >
        {pending ? "Actualizando..." : label}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
