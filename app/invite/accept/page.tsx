import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthCard } from "@/components/auth/auth-card";

export default async function AcceptInvitePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase.rpc("accept_company_invite");

  if (error) {
    return (
      <AuthCard title="No se pudo aceptar la invitación" description="">
        <p className="text-sm text-destructive">{error.message}</p>
      </AuthCard>
    );
  }

  redirect("/");
}
