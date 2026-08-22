-- ============================================================================
-- SERVIX — Fase 2: esquema inicial multi-tenant (empresas, usuarios, RLS)
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ============================================================================
-- TABLAS
-- ============================================================================

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trade_name text,
  logo_url text,
  phone text,
  whatsapp text,
  address text,
  email text,
  business_hours text,
  receipt_footer_text text,
  whatsapp_templates jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'technician')),
  phone text,
  created_at timestamptz not null default now()
);

create table public.company_invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  email text not null,
  role text not null default 'technician' check (role in ('admin', 'technician')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create unique index company_invites_pending_unique
  on public.company_invites (company_id, email)
  where accepted_at is null;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  full_name text not null,
  dni text,
  phone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  contact_phone text,
  notes text,
  created_at timestamptz not null default now()
);

-- company_id NULL = categoría global del sistema (visible a todas las empresas).
-- company_id definido = categoría propia de esa empresa.
create table public.equipment_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique (company_id, slug)
);

-- Contador atómico por empresa para el número de orden (ST-000001, ST-000002, ...)
create table public.order_sequences (
  company_id uuid primary key references public.companies (id) on delete cascade,
  last_number integer not null default 0
);

create table public.repairs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  order_number text,
  customer_id uuid not null references public.customers (id) on delete restrict,
  category_id uuid references public.equipment_categories (id) on delete set null,
  equipment_type_manual text,
  brand text,
  model text,
  serial_number text,
  password_pattern text,
  accessories text,
  declared_fault text,
  physical_condition text,
  observations text,
  status text not null default 'ingresado' check (status in (
    'ingresado', 'presupuesto', 'aceptado', 'rechazado', 'reparado',
    'sin_reparacion', 'retirado_sin_reparacion', 'retirado_y_reparado'
  )),
  -- Ganancia manual e independiente (sección 13) — nunca se calcula sola.
  profit_amount numeric(12, 2) not null default 0 check (profit_amount >= 0),
  -- Totales materializados (mantenidos por trigger) para que historial y
  -- dashboard sean rápidos con miles de filas, sin agregar en cada consulta.
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  total_paid numeric(12, 2) not null default 0 check (total_paid >= 0),
  balance numeric(12, 2) generated always as (total_amount - total_paid) stored,
  entry_date timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, order_number)
);

-- Unifica "conceptos del presupuesto" y "repuestos utilizados": cuando
-- item_type = 'part', cost_amount/supplier_id tienen sentido (info interna,
-- nunca se muestra al cliente); charged_amount siempre es lo que ve el cliente.
create table public.repair_items (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references public.repairs (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  item_type text not null check (item_type in ('part', 'labor', 'other')),
  description text not null,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  supplier_id uuid references public.suppliers (id) on delete set null,
  cost_amount numeric(12, 2) not null default 0 check (cost_amount >= 0),
  charged_amount numeric(12, 2) not null default 0 check (charged_amount >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.repair_status_history (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references public.repairs (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now(),
  note text
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references public.repairs (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash', 'transfer', 'card', 'other')),
  payment_date timestamptz not null default now(),
  notes text,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null unique references public.repairs (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  delivery_type text not null check (delivery_type in ('retirado_reparado', 'retirado_sin_reparacion')),
  delivered_at timestamptz not null default now(),
  delivered_by uuid references public.profiles (id) on delete set null default auth.uid(),
  total_amount numeric(12, 2) not null default 0,
  total_paid numeric(12, 2) not null default 0,
  balance numeric(12, 2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ÍNDICES
-- ============================================================================

create index idx_profiles_company on public.profiles (company_id);

create index idx_customers_company on public.customers (company_id);
create index idx_customers_company_dni on public.customers (company_id, dni);
create index idx_customers_company_phone on public.customers (company_id, phone);
create index idx_customers_name_trgm on public.customers using gin (full_name gin_trgm_ops);

create index idx_suppliers_company on public.suppliers (company_id);

create index idx_repairs_company_status on public.repairs (company_id, status);
create index idx_repairs_company_entry_date on public.repairs (company_id, entry_date desc);
create index idx_repairs_customer on public.repairs (customer_id);
create index idx_repairs_order_number_trgm on public.repairs using gin (order_number gin_trgm_ops);

create index idx_repair_items_repair on public.repair_items (repair_id);
create index idx_repair_status_history_repair on public.repair_status_history (repair_id);
create index idx_payments_repair on public.payments (repair_id);
create index idx_payments_company_date on public.payments (company_id, payment_date);
create index idx_deliveries_company on public.deliveries (company_id);

-- ============================================================================
-- FUNCIONES
-- ============================================================================

-- Resuelve auth.uid() -> company_id una sola vez por statement (STABLE).
-- SECURITY DEFINER + search_path fijo: evita recursión de RLS sobre "profiles"
-- y evita ataques de search_path hijacking.
create or replace function public.get_my_company_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

create trigger trg_repairs_updated_at
  before update on public.repairs
  for each row execute function public.set_updated_at();

create trigger trg_repair_items_updated_at
  before update on public.repair_items
  for each row execute function public.set_updated_at();

-- Evita que un usuario reasigne su propio perfil a otra empresa vía UPDATE.
create or replace function public.prevent_profile_company_change()
returns trigger
language plpgsql
as $$
begin
  if new.company_id is distinct from old.company_id then
    raise exception 'No se puede modificar la empresa asociada al perfil';
  end if;
  return new;
end;
$$;

create trigger trg_profiles_prevent_company_change
  before update on public.profiles
  for each row execute function public.prevent_profile_company_change();

-- Genera el número de orden (ST-000001, ...) de forma atómica por empresa.
create or replace function public.generate_order_number()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_next integer;
begin
  insert into public.order_sequences (company_id, last_number)
  values (new.company_id, 1)
  on conflict (company_id) do update set last_number = order_sequences.last_number + 1
  returning last_number into v_next;

  new.order_number := 'ST-' || lpad(v_next::text, 6, '0');
  return new;
end;
$$;

create trigger trg_repairs_order_number
  before insert on public.repairs
  for each row
  when (new.order_number is null)
  execute function public.generate_order_number();

-- Valida la máquina de estados (sección 11/33) a nivel de base de datos.
create or replace function public.validate_repair_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if not exists (
    select 1 from (values
      ('ingresado', 'presupuesto'),
      ('ingresado', 'sin_reparacion'),
      ('presupuesto', 'aceptado'),
      ('presupuesto', 'rechazado'),
      ('aceptado', 'reparado'),
      ('rechazado', 'retirado_sin_reparacion'),
      ('reparado', 'retirado_y_reparado'),
      ('sin_reparacion', 'retirado_sin_reparacion')
    ) as t (from_status, to_status)
    where t.from_status = old.status and t.to_status = new.status
  ) then
    raise exception 'Transición de estado inválida: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

create trigger trg_repairs_validate_status
  before update on public.repairs
  for each row execute function public.validate_repair_status_transition();

-- Registra automáticamente cada cambio de estado (alta incluida).
create or replace function public.log_repair_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if TG_OP = 'INSERT' then
    insert into public.repair_status_history (repair_id, company_id, previous_status, new_status, changed_by)
    values (new.id, new.company_id, null, new.status, auth.uid());
  elsif TG_OP = 'UPDATE' and new.status is distinct from old.status then
    insert into public.repair_status_history (repair_id, company_id, previous_status, new_status, changed_by)
    values (new.id, new.company_id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger trg_repairs_status_history
  after insert or update on public.repairs
  for each row execute function public.log_repair_status_change();

-- Recalcula repairs.total_amount cuando cambian los conceptos del presupuesto.
create or replace function public.recalc_repair_items_total()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_repair_id uuid;
begin
  v_repair_id := coalesce(new.repair_id, old.repair_id);

  update public.repairs
  set total_amount = coalesce((
    select sum(charged_amount) from public.repair_items where repair_id = v_repair_id
  ), 0) + profit_amount
  where id = v_repair_id;

  return null;
end;
$$;

create trigger trg_repair_items_recalc
  after insert or update or delete on public.repair_items
  for each row execute function public.recalc_repair_items_total();

-- Recalcula repairs.total_amount cuando se edita manualmente la ganancia.
create or replace function public.recalc_repair_total_on_profit_change()
returns trigger
language plpgsql
as $$
begin
  if new.profit_amount is distinct from old.profit_amount then
    new.total_amount := coalesce((
      select sum(charged_amount) from public.repair_items where repair_id = new.id
    ), 0) + new.profit_amount;
  end if;
  return new;
end;
$$;

create trigger trg_repairs_profit_recalc
  before update on public.repairs
  for each row execute function public.recalc_repair_total_on_profit_change();

-- Recalcula repairs.total_paid cuando cambian los pagos registrados.
create or replace function public.recalc_repair_payments_total()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_repair_id uuid;
begin
  v_repair_id := coalesce(new.repair_id, old.repair_id);

  update public.repairs
  set total_paid = coalesce((
    select sum(amount) from public.payments where repair_id = v_repair_id
  ), 0)
  where id = v_repair_id;

  return null;
end;
$$;

create trigger trg_payments_recalc
  after insert or update or delete on public.payments
  for each row execute function public.recalc_repair_payments_total();

-- Bootstrap: crea la empresa y el perfil admin del usuario que se registra.
-- SECURITY DEFINER porque el usuario todavía no tiene profile (no pasaría RLS).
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

  return v_company_id;
end;
$$;

grant execute on function public.create_company_and_owner(text, text) to authenticated;

-- Acepta una invitación pendiente y crea el perfil del técnico invitado.
create or replace function public.accept_company_invite()
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_invite public.company_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'El usuario ya pertenece a una empresa';
  end if;

  select * into v_invite
  from public.company_invites
  where email = (auth.jwt() ->> 'email') and accepted_at is null
  order by created_at desc
  limit 1;

  if v_invite.id is null then
    raise exception 'No se encontró una invitación pendiente para este email';
  end if;

  insert into public.profiles (id, company_id, full_name, role)
  values (
    auth.uid(),
    v_invite.company_id,
    coalesce(auth.jwt() ->> 'full_name', split_part(v_invite.email, '@', 1)),
    v_invite.role
  );

  update public.company_invites set accepted_at = now() where id = v_invite.id;

  return v_invite.company_id;
end;
$$;

grant execute on function public.accept_company_invite() to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.company_invites enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.equipment_categories enable row level security;
alter table public.order_sequences enable row level security;
alter table public.repairs enable row level security;
alter table public.repair_items enable row level security;
alter table public.repair_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.deliveries enable row level security;

-- companies: solo se ve/edita la propia. El alta pasa por create_company_and_owner.
create policy "companies_select_own" on public.companies
  for select using (id = public.get_my_company_id());

create policy "companies_update_own" on public.companies
  for update using (id = public.get_my_company_id())
  with check (id = public.get_my_company_id());

-- profiles: se ven los de la propia empresa; cada uno edita solo su fila
-- (company_id queda protegido además por el trigger de arriba).
create policy "profiles_select_same_company" on public.profiles
  for select using (company_id = public.get_my_company_id());

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- company_invites: gestionadas por miembros de la propia empresa.
create policy "invites_select_own_company" on public.company_invites
  for select using (company_id = public.get_my_company_id());

create policy "invites_insert_own_company" on public.company_invites
  for insert with check (company_id = public.get_my_company_id());

create policy "invites_delete_own_company" on public.company_invites
  for delete using (company_id = public.get_my_company_id());

-- equipment_categories: lectura de categorías globales + propias; escritura solo propias.
create policy "categories_select" on public.equipment_categories
  for select using (company_id is null or company_id = public.get_my_company_id());

create policy "categories_insert_own" on public.equipment_categories
  for insert with check (company_id = public.get_my_company_id());

create policy "categories_update_own" on public.equipment_categories
  for update using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

create policy "categories_delete_own" on public.equipment_categories
  for delete using (company_id = public.get_my_company_id());

-- order_sequences: sin políticas (solo accede la función SECURITY DEFINER).

-- repair_status_history: solo lectura para el cliente (se inserta vía trigger).
create policy "status_history_select_own_company" on public.repair_status_history
  for select using (company_id = public.get_my_company_id());

-- Tablas estándar de negocio: CRUD completo limitado a la propia empresa.
do $$
declare
  t text;
begin
  foreach t in array array['customers', 'suppliers', 'repairs', 'repair_items', 'payments', 'deliveries']
  loop
    execute format(
      'create policy "%1$s_select_own_company" on public.%1$s for select using (company_id = public.get_my_company_id());',
      t
    );
    execute format(
      'create policy "%1$s_insert_own_company" on public.%1$s for insert with check (company_id = public.get_my_company_id());',
      t
    );
    execute format(
      'create policy "%1$s_update_own_company" on public.%1$s for update using (company_id = public.get_my_company_id()) with check (company_id = public.get_my_company_id());',
      t
    );
    execute format(
      'create policy "%1$s_delete_own_company" on public.%1$s for delete using (company_id = public.get_my_company_id());',
      t
    );
  end loop;
end $$;

-- ============================================================================
-- PERMISOS
-- ============================================================================

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- ============================================================================
-- DATOS SEMILLA — categorías del sistema (sección 7)
-- ============================================================================

insert into public.equipment_categories (company_id, name, slug) values
  (null, 'Celular', 'celular'),
  (null, 'Notebook', 'notebook'),
  (null, 'Tablet', 'tablet'),
  (null, 'Televisor', 'televisor'),
  (null, 'PC', 'pc'),
  (null, 'Consola', 'consola'),
  (null, 'Otro', 'otro');
