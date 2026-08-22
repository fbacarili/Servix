# Servix

Sistema universal de gestión para servicios técnicos — multi-tenant, pensado para convertirse en SaaS.

Stack: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Supabase (Postgres + Auth + RLS).

## Estado del proyecto

**Fases 2 a 4 completas**: configuración inicial, esquema de base de datos, autenticación, alta de empresas, invitación de técnicos y RLS (Fase 2); clientes, categorías, nueva reparación y estados (Fase 3); presupuestos (repuestos/mano de obra/otros), proveedores, costos y ganancia manual (Fase 4). También incluye el ticket de ingreso imprimible/descargable en PDF (`/repairs/[id]/ticket`, vía `window.print()`) para entregar al cliente al dejar el equipo. Pagos, caja, WhatsApp y el comprobante de entrega final se implementan en las fases siguientes — ver `/cash` para el placeholder correspondiente.

## Setup

### 1. Crear el proyecto de Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. Copiá `.env.example` a `.env.local` y completá `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` desde *Project Settings > API*.
3. En *Authentication > Providers*, dejá habilitado Email. Si querés que el registro sea inmediato (sin confirmar email) en desarrollo, podés desactivar "Confirm email" en *Authentication > Settings* — el flujo de `/onboarding` ya soporta ambos casos.

### 2. Aplicar el esquema de base de datos

```bash
npx supabase login
npx supabase link --project-ref <tu-project-ref>
npx supabase db push
```

Esto ejecuta `supabase/migrations/20260101000001_init_schema.sql`: crea las tablas, triggers, funciones y políticas RLS, y siembra las categorías de equipo del sistema (Celular, Notebook, Tablet, Televisor, PC, Consola, Otro).

### 3. Regenerar los tipos (opcional pero recomendado)

`types/database.ts` está escrito a mano para no bloquear el desarrollo sin una instancia real. Una vez vinculado el proyecto, regenéralo con:

```bash
npx supabase gen types typescript --linked > types/database.ts
```

### 4. Instalar dependencias y correr

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). `/signup` crea la primera empresa y su usuario administrador.

## Arquitectura

- **Multi-tenant de esquema compartido**: todas las empresas comparten las mismas tablas, aisladas por `company_id` + Row Level Security. Ver el detalle de tablas, triggers y políticas en `supabase/migrations/20260101000001_init_schema.sql`.
- **Server Actions** (`lib/actions/`) concentran la lógica de negocio; los componentes no hablan directo con Supabase salvo lecturas simples en Server Components.
- **`lib/supabase/`**: `client.ts` (browser), `server.ts` (Server Components/Actions), `admin.ts` (service-role, solo para la invitación de técnicos vía Auth Admin API — nunca se expone al cliente).
- **`types/domain.ts`**: enums y labels en español (estados, métodos de pago, categorías) usados por la UI.

## Pendiente de pulir (flags conocidos, no bloqueantes para seguir con la Fase 3)

- El flujo de invitación de técnico (`/invite/accept`) asume que Supabase ya autenticó al usuario invitado vía el link del email; falta una pantalla de "definir contraseña" para una primera experiencia más guiada.
- El comprobante en PDF (Fase 7) se resolvió como impresión desde el navegador (`window.print()` + CSS de impresión), no como generación server-side.
