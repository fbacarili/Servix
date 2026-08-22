import { Badge } from "@/components/ui/badge";
import { REPAIR_STATUS_LABELS, TERMINAL_REPAIR_STATUSES, type RepairStatus } from "@/types/domain";

const STATUS_VARIANT: Record<RepairStatus, "default" | "secondary" | "destructive" | "outline"> = {
  ingresado: "secondary",
  presupuesto: "outline",
  aceptado: "default",
  rechazado: "destructive",
  reparado: "default",
  sin_reparacion: "destructive",
  retirado_sin_reparacion: "secondary",
  retirado_y_reparado: "secondary",
};

export function StatusBadge({ status }: { status: RepairStatus }) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className={TERMINAL_REPAIR_STATUSES.includes(status) ? "opacity-80" : ""}>
      {REPAIR_STATUS_LABELS[status]}
    </Badge>
  );
}
