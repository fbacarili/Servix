"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";

export async function inviteTechnician(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!email) {
    return { error: "Ingresá un email." };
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
    role: "technician",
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

  const supabase = await createClient();
  await supabase.from("company_invites").delete().eq("id", inviteId);
  revalidatePath("/team");
}
