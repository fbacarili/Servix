"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { isSubscriptionStatus } from "@/types/domain";

function toEndOfDay(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.999`).toISOString();
}

function toStartOfDay(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toISOString();
}

export async function activateSubscription(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const periodStart = String(formData.get("periodStart") ?? "").trim();
  const periodEnd = String(formData.get("periodEnd") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId || !periodStart || !periodEnd) {
    return { error: "Completá la fecha de inicio y de vencimiento." };
  }
  if (periodEnd < periodStart) {
    return { error: "El vencimiento no puede ser anterior al inicio." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_activate_subscription", {
    p_company_id: companyId,
    p_period_start: toStartOfDay(periodStart),
    p_period_end: toEndOfDay(periodEnd),
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Suscripción activada." };
}

export async function suspendSubscription(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId) {
    return { error: "Empresa inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_suspend_subscription", {
    p_company_id: companyId,
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Cuenta suspendida." };
}

export async function cancelSubscription(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId) {
    return { error: "Empresa inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_cancel_subscription", {
    p_company_id: companyId,
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Suscripción cancelada." };
}

export async function restartTrial(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const trialEndsAt = String(formData.get("trialEndsAt") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId || !trialEndsAt) {
    return { error: "Completá la fecha de fin de prueba." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_restart_trial", {
    p_company_id: companyId,
    p_trial_ends_at: toEndOfDay(trialEndsAt),
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Período de prueba reiniciado." };
}

export async function changeSubscriptionStatus(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const newStatus = String(formData.get("newStatus") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId || !isSubscriptionStatus(newStatus)) {
    return { error: "Estado inválido." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_change_subscription_status", {
    p_company_id: companyId,
    p_new_status: newStatus,
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Estado actualizado." };
}

export async function changePeriodEnd(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  const newPeriodEnd = String(formData.get("newPeriodEnd") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!companyId || !newPeriodEnd) {
    return { error: "Completá la nueva fecha de vencimiento." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_change_period_end", {
    p_company_id: companyId,
    p_new_period_end: toEndOfDay(newPeriodEnd),
    p_reason: reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath("/admin/companies");
  return { success: "Vencimiento actualizado." };
}
