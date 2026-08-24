import { AuthCard } from "@/components/auth/auth-card";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";

export default function AcceptInvitePage() {
  return (
    <AuthCard title="Aceptar invitación" description="Definí tu contraseña para unirte al equipo">
      <AcceptInviteForm />
    </AuthCard>
  );
}
