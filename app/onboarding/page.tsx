import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthCard } from "@/components/auth/auth-card";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();

  if (profile) {
    redirect("/");
  }

  const metadata = user.user_metadata as { full_name?: string; pending_company_name?: string };

  return (
    <AuthCard title="Un último paso" description="Confirmá los datos de tu empresa para terminar">
      <OnboardingForm
        defaultCompanyName={metadata.pending_company_name ?? ""}
        defaultFullName={metadata.full_name ?? ""}
      />
    </AuthCard>
  );
}
