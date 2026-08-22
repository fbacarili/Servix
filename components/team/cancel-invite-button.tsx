"use client";

import { useTransition } from "react";
import { cancelInvite } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";

export function CancelInviteButton({ inviteId }: { inviteId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => startTransition(() => cancelInvite(inviteId))}
    >
      Cancelar
    </Button>
  );
}
