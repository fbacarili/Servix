"use client";

import { useActionState, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { setPasswordAndAcceptInvite } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Status = "loading" | "ready" | "invalid";

// El link del mail de invitación apunta acá con la sesión codificada en el
// fragmento de la URL (#access_token=...&refresh_token=...) — Supabase lo
// arma así porque su endpoint de verificación no puede escribir cookies en
// nuestro dominio. El fragmento nunca llega al servidor, así que esta parte
// tiene que resolverse en el navegador: se lee, se establece la sesión (eso
// sí persiste como cookie, vía el cliente browser de @supabase/ssr) y recién
// ahí el resto del flujo (definir contraseña, aceptar la invitación) puede
// ser un Server Action normal.
export function AcceptInviteForm() {
  const [status, setStatus] = useState<Status>("loading");
  const [state, formAction, pending] = useActionState(setPasswordAndAcceptInvite, null);

  useEffect(() => {
    const supabase = createClient();

    async function establishSession() {
      const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
      const params = new URLSearchParams(hash);
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState(null, "", window.location.pathname);
        setStatus(error ? "invalid" : "ready");
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      setStatus(session ? "ready" : "invalid");
    }

    establishSession();
  }, []);

  if (status === "loading") {
    return <p className="text-sm text-muted-foreground">Verificando invitación...</p>;
  }

  if (status === "invalid") {
    return (
      <p className="text-sm text-destructive">
        El enlace de invitación no es válido o ya expiró. Pedile a quien te invitó que te envíe una invitación nueva.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <p className="text-sm text-muted-foreground">Creá una contraseña para poder ingresar la próxima vez.</p>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Repetir contraseña</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Guardando..." : "Crear contraseña y continuar"}
      </Button>
    </form>
  );
}
