"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";

export async function upsertRepairItem(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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

  const id = String(formData.get("id") ?? "").trim();
  const repairId = String(formData.get("repairId") ?? "").trim();
  const itemType = String(formData.get("itemType") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const supplierId = String(formData.get("supplierId") ?? "").trim();

  if (!repairId) {
    return { error: "Reparación inválida." };
  }
  if (!["part", "labor", "other"].includes(itemType)) {
    return { error: "Tipo de concepto inválido." };
  }
  if (!description) {
    return { error: "La descripción es obligatoria." };
  }

  const quantity = Number(formData.get("quantity") ?? "1");

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { error: "La cantidad debe ser mayor a cero." };
  }

  // En repuestos, costo interno e importe cobrado son el mismo valor (no se
  // trackea margen por línea) — el cliente carga un único campo "Costo" y
  // ese valor se usa tanto para el costo interno como para el total
  // cobrado. Mano de obra/otros solo tienen "Importe cobrado".
  let costAmount = 0;
  let chargedAmount = 0;

  if (itemType === "part") {
    costAmount = Number(formData.get("costAmount") ?? "0");
    if (!Number.isFinite(costAmount) || costAmount < 0) {
      return { error: "El costo no es válido." };
    }
    chargedAmount = costAmount;
  } else {
    chargedAmount = Number(formData.get("chargedAmount") ?? "0");
    if (!Number.isFinite(chargedAmount) || chargedAmount < 0) {
      return { error: "El importe cobrado no es válido." };
    }
  }

  const payload = {
    repair_id: repairId,
    company_id: profile.company_id,
    item_type: itemType,
    description,
    quantity,
    charged_amount: chargedAmount,
    cost_amount: costAmount,
    supplier_id: itemType === "part" && supplierId ? supplierId : null,
  };

  const { error } = id
    ? await supabase.from("repair_items").update(payload).eq("id", id)
    : await supabase.from("repair_items").insert(payload);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/repairs/${repairId}`);
  return { success: id ? "Concepto actualizado." : "Concepto agregado." };
}

export async function deleteRepairItem(itemId: string, repairId: string) {
  await assertSubscriptionAccessForCurrentUser();

  const supabase = await createClient();
  const { error } = await supabase.from("repair_items").delete().eq("id", itemId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/repairs/${repairId}`);
}

export async function updateRepairProfit(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();

  const repairId = String(formData.get("repairId") ?? "").trim();
  const profitAmount = Number(formData.get("profitAmount") ?? "0");

  if (!repairId) {
    return { error: "Reparación inválida." };
  }
  if (!Number.isFinite(profitAmount) || profitAmount < 0) {
    return { error: "La ganancia no es válida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("repairs").update({ profit_amount: profitAmount }).eq("id", repairId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/repairs/${repairId}`);
  return { success: "Ganancia actualizada." };
}
