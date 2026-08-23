import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { InviteForm } from "@/components/team/invite-form";
import { CancelInviteButton } from "@/components/team/cancel-invite-button";
import { USER_ROLE_LABELS, type UserRole } from "@/types/domain";
import { enforceCompanyAdmin } from "@/lib/team-access";

export default async function TeamPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await enforceCompanyAdmin();

  const { data: profile } = await supabase.from("profiles").select("company_id").eq("id", user.id).single();

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("company_id", profile!.company_id)
      .order("full_name"),
    supabase
      .from("company_invites")
      .select("id, email, role")
      .eq("company_id", profile!.company_id)
      .is("accepted_at", null)
      .order("created_at"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Equipo</h1>

      <Card>
        <CardHeader>
          <CardTitle>Invitar miembro</CardTitle>
        </CardHeader>
        <CardContent>
          <InviteForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Miembros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {members?.map((member) => (
            <div key={member.id} className="flex items-center justify-between text-sm">
              <span>{member.full_name}</span>
              <Badge variant="secondary">{USER_ROLE_LABELS[member.role as UserRole]}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {invites && invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Invitaciones pendientes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {invites.map((invite, i) => (
              <div key={invite.id}>
                {i > 0 && <Separator className="mb-3" />}
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <p>{invite.email}</p>
                    <p className="text-xs text-muted-foreground">{USER_ROLE_LABELS[invite.role as UserRole]}</p>
                  </div>
                  <CancelInviteButton inviteId={invite.id} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
