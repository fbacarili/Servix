"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";
import { assertCompanyAdmin, enforceCompanyAdmin } from "@/lib/team-access";

export async function upsertSupplier(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();
  await enforceCompanyAdmin();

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

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const contactPhone = String(formData.get("contactPhone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!name) {
    return { error: "El nombre del proveedor es obligatorio." };
  }

  const payload = { company_id: profile.company_id, name, contact_phone: contactPhone, notes };

  const { error } = id
    ? await supabase.from("suppliers").update(payload).eq("id", id)
    : await supabase.from("suppliers").insert(payload);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/suppliers");
  return { success: id ? "Proveedor actualizado." : "Proveedor creado." };
}

export async function deleteSupplier(supplierId: string) {
  await assertSubscriptionAccessForCurrentUser();
  await assertCompanyAdmin();

  const supabase = await createClient();
  const { error } = await supabase.from("suppliers").delete().eq("id", supplierId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/suppliers");
}
