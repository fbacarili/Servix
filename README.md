# Servix

Sistema universal de gestión para servicios técnicos — multi-tenant, pensado para convertirse en SaaS.

Stack: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Supabase (Postgres + Auth + RLS).

## Estado del proyecto

**Fases 1 a 10 completas** (ver `AGENTS.md`/historial de commits para el detalle fase por fase):

- **Multi-tenant y auth**: alta de empresa self-service, invitación de técnicos, RLS en todas las tablas de negocio, más una capa adicional de triggers que rechaza referencias cruzadas entre empresas (ver "Seguridad" abajo).
- **Reparaciones**: clientes (búsqueda/alta inline), categorías de equipo con campos dinámicos, número de orden autogenerado, máquina de estados validada en la base de datos, historial de cambios.
- **Presupuestos**: conceptos (repuesto/mano de obra/otro), proveedores, costo interno vs. importe cobrado, ganancia manual independiente.
- **Pagos y caja**: registro de pagos/señas, saldo calculado automáticamente, caja con filtros por período.
- **WhatsApp**: mensajes prearmados (wa.me) según el estado de la reparación, con plantillas configurables por empresa.
- **Comprobantes**: ticket de ingreso (`/repairs/[id]/ticket`) y comprobante de entrega (`/repairs/[id]/receipt`), ambos imprimibles/descargables como PDF vía `window.print()`.
- **Entregas**: registro atómico (estado + snapshot de totales) vía función SQL.
- **Dashboard**: contadores por estado, caja del día, ganancia total y ganancia por mes (seleccionable).
- **Historial**: búsqueda por orden/nombre/DNI/teléfono + filtros por estado, categoría y rango de fechas.
- **PWA**: instalable (manifest + íconos + service worker mínimo). Sin funcionamiento offline todavía — ver "Pendiente" abajo.
- **Responsive**: mobile-first en toda la app; las tablas con muchas columnas (presupuesto) se convierten en lista de tarjetas en mobile.

No hay tests automatizados (decisión consciente: el proyecto todavía cambia rápido, se prioriza QA manual — revisar si conviene sumarlos cuando el producto se estabilice).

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

Esto ejecuta, en orden, todas las migraciones de `supabase/migrations/`:

- `20260101000001_init_schema.sql` — tablas, triggers, funciones, políticas RLS y categorías de equipo del sistema.
- `20260101000002_deliver_repair.sql` — función `deliver_repair()` (registra la entrega de forma atómica).
- `20260101000003_multitenant_reference_guards.sql` — triggers que rechazan referencias cruzadas entre empresas (repair_id/customer_id/category_id/supplier_id de otra empresa).

Si ya tenías el proyecto vinculado desde una fase anterior, correr `npx supabase db push` de nuevo aplica solo las migraciones nuevas.

### 3. Regenerar los tipos (recomendado después de cada migración nueva)

```bash
npx supabase gen types typescript --linked > types/database.ts
```

Los enums de negocio (estado, rol, método de pago, etc.) están declarados a mano en `types/domain.ts` porque son columnas `text` + `check`, no `enum` nativo de Postgres — el generador no conserva el literal union para esos casos, así que no se pisan al regenerar.

### 4. Instalar dependencias y correr

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). `/signup` crea la primera empresa y su usuario administrador.

Para probar desde el celular en la misma red: usá la IP de red que muestra `next dev` (no `localhost`) — `allowedDevOrigins` en `next.config.ts` ya permite rangos de IP privada comunes, así que el JS no queda bloqueado por venir de un origen distinto.

## Arquitectura

- **Multi-tenant de esquema compartido**: todas las empresas comparten las mismas tablas, aisladas por `company_id` + Row Level Security. Ver tablas/triggers/políticas en `supabase/migrations/`.
- **Server Actions** (`lib/actions/`) concentran la lógica de negocio; los componentes no hablan directo con Supabase salvo lecturas simples en Server Components.
- **`lib/supabase/`**: `client.ts` (browser), `server.ts` (Server Components/Actions), `admin.ts` (service-role, solo para la invitación de técnicos vía Auth Admin API — nunca se expone al cliente).
- **`types/domain.ts`**: enums y labels en español (estados, métodos de pago, categorías) usados por la UI.

## Seguridad

- RLS por `company_id` en todas las tablas de negocio (`get_my_company_id()` resuelve la empresa del usuario autenticado).
- **Defensa en profundidad contra referencias cruzadas**: las políticas RLS de INSERT solo validan que una fila nueva declare su propio `company_id` — no validan por sí solas que sus claves foráneas (`repair_id`, `customer_id`, `category_id`, `supplier_id`) pertenezcan a esa misma empresa. Una auditoría en la Fase 10 encontró que esto permitía, en `repair_items` y `payments`, corromper en silencio los totales de una reparación ajena (los triggers de recálculo son `SECURITY DEFINER` y sumaban sin filtrar por empresa). Se corrigió con triggers `BEFORE INSERT/UPDATE` que rechazan la fila si alguna FK no pertenece a la empresa del que escribe — ver `20260101000003_multitenant_reference_guards.sql`.
- El service-role key (`lib/supabase/admin.ts`) solo se usa server-side para la invitación de técnicos vía Auth Admin API.

## Pendiente / decisiones conscientes de alcance

- El flujo de invitación de técnico (`/invite/accept`) asume que Supabase ya autenticó al usuario invitado vía el link del email; falta una pantalla de "definir contraseña" para una primera experiencia más guiada.
- Los comprobantes (ticket de ingreso y de entrega) se resolvieron como impresión desde el navegador (`window.print()` + CSS de impresión), no como generación de PDF server-side.
- PWA: instalable, pero sin cacheo offline — el service worker (`public/sw.js`) existe solo para cumplir el criterio de instalabilidad.
- Los íconos de la app (`lib/app-icon.tsx`) son un placeholder generado por código ("S" sobre fondo oscuro) — reemplazar por el logo real cuando exista.
- Sin tests automatizados (ver "Estado del proyecto").
