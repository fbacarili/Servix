import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SubscriptionAccessReason } from "@/lib/subscription-access";

const MESSAGES: Record<SubscriptionAccessReason, { title: string; body: string }> = {
  SUSPENDED: {
    title: "Cuenta suspendida",
    body: "El acceso de tu comercio a Servix fue suspendido. Tus datos siguen guardados y no se pierden: se restablecen apenas se reactive la cuenta.",
  },
  CANCELLED: {
    title: "Suscripción cancelada",
    body: "La suscripción de tu comercio fue cancelada. Tus datos siguen guardados. Contactá a Servix si querés reactivar la cuenta.",
  },
  TRIAL_EXPIRED: {
    title: "Período de prueba finalizado",
    body: "Tu período de prueba terminó. Contactá a Servix para activar tu suscripción y seguir usando el sistema.",
  },
  EXPIRED: {
    title: "Suscripción vencida",
    body: "Tu suscripción venció y ya pasó el período de gracia. Contactá a Servix para regularizar el pago y recuperar el acceso.",
  },
  NO_SUBSCRIPTION: {
    title: "Sin suscripción activa",
    body: "Tu comercio no tiene una suscripción cargada. Contactá a Servix para activar tu cuenta.",
  },
};

function isAccessReason(value: string | undefined): value is SubscriptionAccessReason {
  return !!value && value in MESSAGES;
}

// Página a la que redirige enforceSubscriptionAccess() cuando una empresa no
// tiene acceso. A propósito no vuelve a llamar esa función acá — si lo
// hiciera y por algún motivo el bloqueo persistiera, se generaría un loop de
// redirects contra sí misma.
export default async function SuspendedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { reason } = await searchParams;
  const message = isAccessReason(reason) ? MESSAGES[reason] : MESSAGES.NO_SUBSCRIPTION;

  return (
    <div className="flex min-h-svh items-center justify-center bg-gradient-to-b from-accent/40 via-background to-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-base font-bold text-primary-foreground">
            S
          </span>
          <span className="text-xl font-semibold">Servix</span>
        </div>

        <Card>
          <CardHeader className="items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Lock className="size-6" />
            </span>
            <CardTitle className="text-xl">{message.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">{message.body}</p>
            <form action={signOut}>
              <Button type="submit" variant="outline" className="w-full">
                Cerrar sesión
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
