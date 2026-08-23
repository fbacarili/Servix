"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";

export async function deliverRepair(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();

  const repairId = String(formData.get("repairId") ?? "").trim();
  const deliveryType = String(formData.get("deliveryType") ?? "").trim();
  const deliveredAtRaw = String(formData.get("deliveredAt") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!repairId) {
    return { error: "Reparación inválida." };
  }
  if (!["retirado_reparado", "retirado_sin_reparacion"].includes(deliveryType)) {
    return { error: "Tipo de entrega inválido." };
  }
  if (!deliveredAtRaw) {
    return { error: "La fecha de entrega es obligatoria." };
  }

  const deliveredAt = new Date(`${deliveredAtRaw}T12:00:00`).toISOString();

  const supabase = await createClient();
  const { error } = await supabase.rpc("deliver_repair", {
    p_repair_id: repairId,
    p_delivery_type: deliveryType,
    p_delivered_at: deliveredAt,
    p_notes: notes,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/repairs/${repairId}`);
  revalidatePath("/repairs");
  revalidatePath("/");
  redirect(`/repairs/${repairId}/receipt`);
}
