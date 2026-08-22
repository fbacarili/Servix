import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";

export default function SignupPage() {
  return (
    <AuthCard title="Registrá tu servicio técnico" description="Creá tu cuenta y empezá a gestionar reparaciones">
      <SignupForm />
    </AuthCard>
  );
}
