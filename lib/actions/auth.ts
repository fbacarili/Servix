"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; success?: string } | null;

export async function signUp(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const companyName = String(formData.get("companyName") ?? "").trim();

  if (!email || !password || !fullName || !companyName) {
    return { error: "Completá todos los campos." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, pending_company_name: companyName } },
  });

  if (error) {
    return { error: error.message };
  }

  // Si el proyecto de Supabase exige confirmación de email, todavía no hay
  // sesión activa acá — el alta de la empresa se completa en /onboarding
  // apenas el usuario confirme e inicie sesión por primera vez.
  if (!data.session) {
    redirect("/signup/check-email");
  }

  const { error: rpcError } = await supabase.rpc("create_company_and_owner", {
    p_company_name: companyName,
    p_full_name: fullName,
  });

  if (rpcError) {
    return { error: rpcError.message };
  }

  redirect("/");
}

export async function signIn(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Completá email y contraseña." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Email o contraseña incorrectos." };
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// Se llama desde /invite/accept una vez que el navegador ya estableció la
// sesión temporal del link de invitación (ver components/auth/accept-invite-form.tsx
// — esa parte tiene que ser client-side porque Supabase manda los tokens en
// el fragmento de la URL, que nunca llega al servidor). Acá, ya autenticado,
// se define la contraseña real (el usuario invitado nunca tuvo una) y recién
// entonces se lo asocia a la empresa.
export async function setPasswordAndAcceptInvite(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "El enlace de invitación no es válido o ya expiró. Pedí que te reenvíen la invitación." };
  }

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) {
    return { error: passwordError.message };
  }

  const { error: acceptError } = await supabase.rpc("accept_company_invite");
  // Si ya se había aceptado en un envío anterior (doble clic, recarga), no
  // es un error real — la contraseña ya quedó configurada, que es lo que
  // importa acá.
  if (acceptError && !acceptError.message.includes("ya pertenece a una empresa")) {
    return { error: acceptError.message };
  }

  redirect("/");
}

export async function completeOnboarding(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const companyName = String(formData.get("companyName") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();

  if (!companyName || !fullName) {
    return { error: "Completá todos los campos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_company_and_owner", {
    p_company_name: companyName,
    p_full_name: fullName,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/");
}
