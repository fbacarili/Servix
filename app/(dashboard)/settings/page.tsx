import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "@/components/settings/settings-form";
import { LogoForm } from "@/components/settings/logo-form";
import { WhatsAppTemplatesForm } from "@/components/settings/whatsapp-templates-form";
import { getWhatsAppTemplates } from "@/lib/whatsapp";
import { enforceCompanyAdmin } from "@/lib/team-access";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await enforceCompanyAdmin();

  const { data: profile } = await supabase.from("profiles").select("company_id").eq("id", user.id).single();
  const { data: company } = await supabase.from("companies").select("*").eq("id", profile!.company_id).single();

  if (!company) {
    redirect("/onboarding");
  }

  const whatsappTemplates = getWhatsAppTemplates(company.whatsapp_templates as Record<string, unknown> | null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Configuración de la empresa</h1>
      <Card>
        <CardHeader>
          <CardTitle>Datos del comercio</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm company={company} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logo</CardTitle>
        </CardHeader>
        <CardContent>
          <LogoForm logoUrl={company.logo_url} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mensajes de WhatsApp</CardTitle>
        </CardHeader>
        <CardContent>
          <WhatsAppTemplatesForm templates={whatsappTemplates} />
        </CardContent>
      </Card>
    </div>
  );
}
