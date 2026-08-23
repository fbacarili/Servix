import { Badge } from "@/components/ui/badge";
import { SUBSCRIPTION_DISPLAY_LABELS, type SubscriptionDisplayStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

const VARIANT: Record<SubscriptionDisplayStatus, "default" | "secondary" | "destructive" | "outline"> = {
  TRIAL: "outline",
  ACTIVE: "default",
  EXPIRING_SOON: "outline",
  EXPIRED: "destructive",
  SUSPENDED: "destructive",
  CANCELLED: "secondary",
};

export function SubscriptionStatusBadge({ status }: { status: SubscriptionDisplayStatus }) {
  return (
    <Badge
      variant={VARIANT[status]}
      className={cn(status === "EXPIRING_SOON" && "border-amber-400/40 text-amber-400")}
    >
      {SUBSCRIPTION_DISPLAY_LABELS[status]}
    </Badge>
  );
}
