-- ============================================================================
-- SERVIX — Suscripciones/licencias (gestión MANUAL) + administrador global.
--
-- Alcance de esta migración (Fase 1 del plan de suscripciones): modelo de
-- datos, RLS y funciones de soporte. NO implementa bloqueo de acceso todavía
-- (eso es la Fase 5) ni ningún proveedor de pago — status y fechas se
-- gestionan a mano desde el futuro panel admin.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- plans — preparado para planes futuros, sin UI de gestión todavía.
-- ----------------------------------------------------------------------------

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.plans (name, slug) values ('Estándar', 'estandar');

-- ----------------------------------------------------------------------------
-- platform_admins — administradores globales de SERVIX (distinto del rol
-- 'admin' de public.profiles, que es intra-empresa). Sin política de
-- INSERT/UPDATE/DELETE expuesta: otorgar/revocar acceso de plataforma se
-- hace únicamente por SQL directo (service role / SQL editor de Supabase),
-- nunca desde la app — así ningún bug de la aplicación puede autootorgar
-- este permiso.
-- ----------------------------------------------------------------------------

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Resuelve si el usuario autenticado es platform admin. SECURITY DEFINER +
-- search_path fijo, mismo patrón que get_my_company_id(). Se define acá,
-- antes de cualquier policy que la use.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid());
$$;

alter table public.plans enable row level security;

-- Legible por cualquier usuario autenticado (no es información sensible);
-- solo un platform admin puede crear/editar planes (sin interfaz todavía).
create policy "plans_select_all" on public.plans
  for select using (true);

create policy "plans_write_platform_admin" on public.plans
  for insert with check (public.is_platform_admin());

create policy "plans_update_platform_admin" on public.plans
  for update using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.platform_admins enable row level security;

create policy "platform_admins_select_self_or_admin" on public.platform_admins
  for select using (user_id = auth.uid() or public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- subscriptions — una fila por empresa. `status` es siempre manual (lo
-- escribe un platform admin); el "estado efectivo" que decide el acceso
-- (considerando vencimiento + período de gracia) se calcula en el momento
-- de leer, no se persiste — ver README para el detalle de esa lógica
-- (Fase 5 del plan de suscripciones).
-- ----------------------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.companies (id) on delete cascade,
  plan_id uuid references public.plans (id),
  status text not null default 'TRIAL' check (status in ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED')),
  -- Preparado para automatizar cobros a futuro (Mercado Pago/Stripe) sin
  -- rehacer el modelo — no se implementa ningún proveedor todavía.
  payment_provider text not null default 'MANUAL' check (payment_provider in ('MANUAL', 'MERCADOPAGO', 'STRIPE')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  grace_period_days integer not null default 7 check (grace_period_days >= 0),
  suspended_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_subscriptions_company on public.subscriptions (company_id);
create index idx_subscriptions_status on public.subscriptions (status);

create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

-- Cada empresa puede ver (solo lectura) su propia suscripción — para
-- mostrar "tu plan vence el ..." en su propia configuración más adelante.
create policy "subscriptions_select_own_company" on public.subscriptions
  for select using (company_id = public.get_my_company_id());

create policy "subscriptions_select_platform_admin" on public.subscriptions
  for select using (public.is_platform_admin());

create policy "subscriptions_insert_platform_admin" on public.subscriptions
  for insert with check (public.is_platform_admin());

create policy "subscriptions_update_platform_admin" on public.subscriptions
  for update using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Sin policy de DELETE: la suscripción de una empresa nunca se borra, solo
-- cambia de estado (igual que nunca se borran sus datos operativos).

-- ----------------------------------------------------------------------------
-- subscription_events — auditoría append-only de cambios hechos por
-- platform admins. Sin acceso para usuarios de empresa (es una herramienta
-- interna de soporte, no información de cara al cliente).
-- ----------------------------------------------------------------------------

create table public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  action text not null,
  previous_status text,
  new_status text,
  changed_by uuid references auth.users (id) on delete set null,
  reason text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index idx_subscription_events_company on public.subscription_events (company_id, created_at desc);

alter table public.subscription_events enable row level security;

create policy "subscription_events_select_platform_admin" on public.subscription_events
  for select using (public.is_platform_admin());

create policy "subscription_events_insert_platform_admin" on public.subscription_events
  for insert with check (public.is_platform_admin());

-- Sin UPDATE/DELETE: registro inmutable.

-- ----------------------------------------------------------------------------
-- Los platform admins necesitan poder VER todas las empresas (para el
-- panel de administración) además de lo que ya podían ver los propios
-- miembros de cada empresa. Se agrega como policy adicional — no se toca
-- ni se reemplaza la policy existente "companies_select_own".
-- ----------------------------------------------------------------------------

create policy "companies_select_platform_admin" on public.companies
  for select using (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- Backfill: las empresas que ya existen (creadas antes de esta migración)
-- quedan ACTIVE y sin vencimiento — nadie que ya esté usando el sistema
-- pierde acceso por este cambio.
-- ----------------------------------------------------------------------------

insert into public.subscriptions (company_id, plan_id, status, payment_provider)
select c.id, (select id from public.plans where slug = 'estandar'), 'ACTIVE', 'MANUAL'
from public.companies c
where not exists (select 1 from public.subscriptions s where s.company_id = c.id);

-- ----------------------------------------------------------------------------
-- Las empresas nuevas (alta self-service) arrancan en TRIAL de 14 días.
-- CREATE OR REPLACE del mismo cuerpo original + el insert de suscripción,
-- dentro de la misma transacción implícita — no se toca ninguna fila
-- existente, solo el comportamiento de las altas futuras.
-- ----------------------------------------------------------------------------

create or replace function public.create_company_and_owner(
  p_company_name text,
  p_full_name text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_company_id uuid;
  v_default_plan_id uuid;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'El usuario ya pertenece a una empresa';
  end if;

  insert into public.companies (name) values (p_company_name)
  returning id into v_company_id;

  insert into public.profiles (id, company_id, full_name, role)
  values (auth.uid(), v_company_id, p_full_name, 'admin');

  select id into v_default_plan_id from public.plans where slug = 'estandar';

  insert into public.subscriptions (company_id, plan_id, status, trial_ends_at)
  values (v_company_id, v_default_plan_id, 'TRIAL', now() + interval '14 days');

  return v_company_id;
end;
$$;
