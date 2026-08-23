"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { REPAIR_STATUS_TRANSITIONS, isRepairStatus, type RepairStatus } from "@/types/domain";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";

export async function searchCustomers(query: string) {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  // El "or()" de PostgREST interpreta "," y "(" ")" como separadores de
  // condiciones — se sanitizan para que el texto ingresado no altere el
  // filtro en sí (no es una vulnerabilidad de SQL injection, pero sí podría
  // romper o ampliar la búsqueda de forma inesperada).
  const safe = trimmed.replace(/[,()]/g, " ").trim();
  if (!safe) {
    return [];
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("id, full_name, dni, phone")
    .or(`full_name.ilike.%${safe}%,dni.ilike.%${safe}%,phone.ilike.%${safe}%`)
    .order("full_name")
    .limit(8);

  return data ?? [];
}

export async function createRepair(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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

  const customerMode = String(formData.get("customerMode") ?? "existing");
  let customerId: string;

  if (customerMode === "new") {
    const fullName = String(formData.get("newCustomerFullName") ?? "").trim();
    const phone = String(formData.get("newCustomerPhone") ?? "").trim();
    const dni = String(formData.get("newCustomerDni") ?? "").trim();

    if (!fullName || !phone) {
      return { error: "El nombre y el teléfono del cliente son obligatorios." };
    }

    const { data: newCustomer, error: customerError } = await supabase
      .from("customers")
      .insert({ company_id: profile.company_id, full_name: fullName, phone, dni: dni || null })
      .select("id")
      .single();

    if (customerError || !newCustomer) {
      return { error: customerError?.message ?? "No se pudo crear el cliente." };
    }

    customerId = newCustomer.id;
  } else {
    const existingId = String(formData.get("customerId") ?? "");
    if (!existingId) {
      return { error: "Seleccioná un cliente." };
    }
    customerId = existingId;
  }

  const declaredFault = String(formData.get("declaredFault") ?? "").trim();
  if (!declaredFault) {
    return { error: "Describí la falla declarada por el cliente." };
  }

  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const equipmentTypeManual = String(formData.get("equipmentTypeManual") ?? "").trim() || null;
  const brand = String(formData.get("brand") ?? "").trim() || null;
  const model = String(formData.get("model") ?? "").trim() || null;
  const serialNumber = String(formData.get("serialNumber") ?? "").trim() || null;
  const passwordPattern = String(formData.get("passwordPattern") ?? "").trim() || null;
  const accessories = String(formData.get("accessories") ?? "").trim() || null;
  const physicalCondition = String(formData.get("physicalCondition") ?? "").trim() || null;
  const observations = String(formData.get("observations") ?? "").trim() || null;

  const { data: repair, error: repairError } = await supabase
    .from("repairs")
    .insert({
      company_id: profile.company_id,
      customer_id: customerId,
      category_id: categoryId,
      equipment_type_manual: equipmentTypeManual,
      brand,
      model,
      serial_number: serialNumber,
      password_pattern: passwordPattern,
      accessories,
      declared_fault: declaredFault,
      physical_condition: physicalCondition,
      observations,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (repairError || !repair) {
    // El trigger validate_repair_references() rechaza (con mensaje propio)
    // un customer_id/category_id que no pertenezca a esta empresa.
    return { error: repairError?.message ?? "No se pudo crear la reparación." };
  }

  redirect(`/repairs/${repair.id}`);
}

export async function updateRepairStatus(repairId: string, currentStatus: string, newStatus: string) {
  await assertSubscriptionAccessForCurrentUser();

  if (!isRepairStatus(currentStatus) || !isRepairStatus(newStatus)) {
    throw new Error("Estado inválido.");
  }

  const allowed: RepairStatus[] = REPAIR_STATUS_TRANSITIONS[currentStatus];
  if (!allowed.includes(newStatus)) {
    throw new Error(`No se puede pasar de "${currentStatus}" a "${newStatus}".`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("repairs").update({ status: newStatus }).eq("id", repairId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/repairs/${repairId}`);
  revalidatePath("/repairs");
  revalidatePath("/");
}
