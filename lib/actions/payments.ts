"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";

export async function createPayment(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();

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

  const repairId = String(formData.get("repairId") ?? "").trim();
  const paymentMethod = String(formData.get("paymentMethod") ?? "").trim();
  const amount = Number(formData.get("amount") ?? "0");
  const paymentDateRaw = String(formData.get("paymentDate") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!repairId) {
    return { error: "Reparación inválida." };
  }
  if (!["cash", "transfer", "card", "other"].includes(paymentMethod)) {
    return { error: "Método de pago inválido." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "El importe debe ser mayor a cero." };
  }

  const paymentDate = paymentDateRaw ? new Date(`${paymentDateRaw}T12:00:00`).toISOString() : new Date().toISOString();

  const { error } = await supabase.from("payments").insert({
    repair_id: repairId,
    company_id: profile.company_id,
    amount,
    payment_method: paymentMethod,
    payment_date: paymentDate,
    notes,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/repairs/${repairId}`);
  revalidatePath("/cash");
  return { success: "Pago registrado." };
}

export async function deletePayment(paymentId: string, repairId: string) {
  await assertSubscriptionAccessForCurrentUser();

  const supabase = await createClient();
  const { error } = await supabase.from("payments").delete().eq("id", paymentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/repairs/${repairId}`);
  revalidatePath("/cash");
}
