"use client";

import { useActionState } from "react";
import { inviteTeamMember } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { USER_ROLE_LABELS, type UserRole } from "@/types/domain";

export function InviteForm() {
  const [state, formAction, pending] = useActionState(inviteTeamMember, null);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required placeholder="miembro@ejemplo.com" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">Rol</Label>
        <Select name="role" defaultValue="technician">
          <SelectTrigger id="role" className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.entries(USER_ROLE_LABELS) as [UserRole, string][]).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando..." : "Invitar"}
      </Button>
      {state?.error && <p className="text-sm text-destructive sm:ml-2">{state.error}</p>}
      {state?.success && <p className="text-sm text-emerald-400 sm:ml-2">{state.success}</p>}
    </form>
  );
}
