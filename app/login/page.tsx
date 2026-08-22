import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <AuthCard title="Ingresar" description="Accedé a tu cuenta de Servix">
      <LoginForm />
    </AuthCard>
  );
}
