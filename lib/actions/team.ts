"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";
import { assertCompanyAdmin, enforceCompanyAdmin } from "@/lib/team-access";
import { isUserRole } from "@/types/domain";

export async function inviteTeamMember(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();
  await enforceCompanyAdmin();

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = String(formData.get("role") ?? "");

  if (!email) {
    return { error: "Ingresá un email." };
  }
  if (!isUserRole(role)) {
    return { error: "Elegí un rol válido." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autenticado." };
  }

  const { data: profile } = await supabase.from("profiles").select("company_id").eq("id", user.id).single();

  if (!profile) {
    return { error: "Perfil no encontrado." };
  }

  const { error: insertError } = await supabase.from("company_invites").insert({
    company_id: profile.company_id,
    email,
    role,
    invited_by: user.id,
  });

  if (insertError) {
    const message =
      insertError.code === "23505" ? "Ya existe una invitación pendiente para ese email." : insertError.message;
    return { error: message };
  }

  const admin = createAdminClient();
  const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL}/invite/accept`;
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });

  if (inviteError) {
    return { error: `Invitación registrada, pero no se pudo enviar el email: ${inviteError.message}` };
  }

  revalidatePath("/team");
  return { success: `Invitación enviada a ${email}.` };
}

export async function cancelInvite(inviteId: string) {
  await assertSubscriptionAccessForCurrentUser();
  await assertCompanyAdmin();

  const supabase = await createClient();
  await supabase.from("company_invites").delete().eq("id", inviteId);
  revalidatePath("/team");
}
