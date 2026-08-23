"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/actions/auth";
import { assertSubscriptionAccessForCurrentUser, enforceSubscriptionAccessForCurrentUser } from "@/lib/subscription-access";
import { assertCompanyAdmin, enforceCompanyAdmin } from "@/lib/team-access";

const LOGO_BUCKET = "company-logos";
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

function pathFromPublicUrl(publicUrl: string): string | null {
  const marker = `/${LOGO_BUCKET}/`;
  const index = publicUrl.indexOf(marker);
  return index === -1 ? null : publicUrl.slice(index + marker.length);
}

export async function uploadCompanyLogo(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await enforceSubscriptionAccessForCurrentUser();
  await enforceCompanyAdmin();

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Elegí una imagen." };
  }
  if (!(file.type in ALLOWED_LOGO_TYPES)) {
    return { error: "El logo debe ser PNG, JPG, WEBP o SVG." };
  }
  if (file.size > MAX_LOGO_BYTES) {
    return { error: "El logo no puede pesar más de 2 MB." };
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

  const { data: company } = await supabase
    .from("companies")
    .select("logo_url")
    .eq("id", profile.company_id)
    .single();

  const path = `${profile.company_id}/logo-${Date.now()}.${ALLOWED_LOGO_TYPES[file.type]}`;

  const { error: uploadError } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, {
    contentType: file.type,
  });

  if (uploadError) {
    return { error: uploadError.message };
  }

  const { data: publicUrlData } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);

  const { error: updateError } = await supabase
    .from("companies")
    .update({ logo_url: publicUrlData.publicUrl })
    .eq("id", profile.company_id);

  if (updateError) {
    return { error: updateError.message };
  }

  const previousPath = company?.logo_url ? pathFromPublicUrl(company.logo_url) : null;
  if (previousPath) {
    await supabase.storage.from(LOGO_BUCKET).remove([previousPath]);
  }

  revalidatePath("/settings");
  return { success: "Logo actualizado." };
}

export async function removeCompanyLogo(): Promise<void> {
  await assertSubscriptionAccessForCurrentUser();
  await assertCompanyAdmin();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("No autenticado.");
  }

  const { data: profile } = await supabase.from("profiles").select("company_id").eq("id", user.id).single();
  if (!profile) {
    throw new Error("Perfil no encontrado.");
  }

  const { data: company } = await supabase
    .from("companies")
    .select("logo_url")
    .eq("id", profile.company_id)
    .single();

  const { error } = await supabase.from("companies").update({ logo_url: null }).eq("id", profile.company_id);
  if (error) {
    throw new Error(error.message);
  }

  const previousPath = company?.logo_url ? pathFromPublicUrl(company.logo_url) : null;
  if (previousPath) {
    await supabase.storage.from(LOGO_BUCKET).remove([previousPath]);
  }

  revalidatePath("/settings");
}
