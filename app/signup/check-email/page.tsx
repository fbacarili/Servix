import { AuthCard } from "@/components/auth/auth-card";

export default function CheckEmailPage() {
  return (
    <AuthCard title="Confirmá tu email" description="Te enviamos un enlace de confirmación">
      <p className="text-sm text-muted-foreground">
        Abrí el email que te enviamos y confirmá tu cuenta para terminar de crear tu empresa en Servix.
      </p>
    </AuthCard>
  );
}
