"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { WHATSAPP_TEMPLATE_LABELS, type WhatsAppTemplateKey } from "@/lib/whatsapp";
import { enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";
import { enforceCompanyAdmin } from "@/lib/team-access";

export async function updateCompanySettings(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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

  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { error: "El nombre comercial es obligatorio." };
  }

  const payload = {
    name,
    trade_name: String(formData.get("tradeName") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    whatsapp: String(formData.get("whatsapp") ?? "").trim() || null,
    address: String(formData.get("address") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    business_hours: String(formData.get("businessHours") ?? "").trim() || null,
    receipt_footer_text: String(formData.get("receiptFooterText") ?? "").trim() || null,
  };

  const { error } = await supabase.from("companies").update(payload).eq("id", profile.company_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  return { success: "Datos guardados." };
}

export async function updateWhatsAppTemplates(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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

  const templates: Record<WhatsAppTemplateKey, string> = {
    budget: "",
    ready: "",
    not_repaired: "",
  };

  for (const key of Object.keys(WHATSAPP_TEMPLATE_LABELS) as WhatsAppTemplateKey[]) {
    const value = String(formData.get(key) ?? "").trim();
    if (!value) {
      return { error: `El mensaje de "${WHATSAPP_TEMPLATE_LABELS[key]}" es obligatorio.` };
    }
    templates[key] = value;
  }

  const { error } = await supabase
    .from("companies")
    .update({ whatsapp_templates: templates })
    .eq("id", profile.company_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  return { success: "Mensajes de WhatsApp actualizados." };
}
