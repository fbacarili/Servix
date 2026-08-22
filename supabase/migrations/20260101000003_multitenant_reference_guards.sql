-- ============================================================================
-- SERVIX — Fase 10: refuerzo de aislamiento multi-tenant.
--
-- Hallazgo de la auditoría: las políticas RLS de INSERT solo validan que la
-- FILA NUEVA declare su propio company_id correctamente — no validan que las
-- claves foráneas que esa fila referencia (repair_id, customer_id,
-- category_id, supplier_id) pertenezcan a esa misma empresa. Un usuario
-- autenticado de la Empresa A podía insertar un repair_item o un payment con
-- repair_id de una reparación de la Empresa B (pasando su propio company_id
-- en la fila nueva, que sí cumple el WITH CHECK). Como los triggers de
-- recalculo (recalc_repair_items_total / recalc_repair_payments_total) son
-- SECURITY DEFINER y sumaban por repair_id sin filtrar por company_id, esto
-- permitía corromper en silencio el total_amount/total_paid de la reparación
-- ajena.
--
-- Fix en dos capas:
-- 1) Triggers BEFORE INSERT/UPDATE que rechazan la fila si la FK apunta a un
--    registro de otra empresa (o inexistente) - la fila nunca llega a existir.
-- 2) Los triggers de recálculo ahora filtran también por company_id, como
--    defensa adicional por si algún dato llegara a quedar inconsistente.
-- ============================================================================

-- --------------------------------------------------------------------------
-- Capa 1: rechazar referencias cruzadas entre empresas
-- --------------------------------------------------------------------------

create or replace function public.validate_repair_references()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.customers where id = new.customer_id and company_id = new.company_id
  ) then
    raise exception 'El cliente no pertenece a esta empresa';
  end if;

  if new.category_id is not null and not exists (
    select 1 from public.equipment_categories
    where id = new.category_id and (company_id is null or company_id = new.company_id)
  ) then
    raise exception 'La categoría no pertenece a esta empresa';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_repairs_validate_references on public.repairs;
create trigger trg_repairs_validate_references
  before insert or update of customer_id, category_id, company_id on public.repairs
  for each row execute function public.validate_repair_references();

create or replace function public.validate_repair_item_references()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.repairs where id = new.repair_id and company_id = new.company_id
  ) then
    raise exception 'La reparación no pertenece a esta empresa';
  end if;

  if new.supplier_id is not null and not exists (
    select 1 from public.suppliers where id = new.supplier_id and company_id = new.company_id
  ) then
    raise exception 'El proveedor no pertenece a esta empresa';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_repair_items_validate_references on public.repair_items;
create trigger trg_repair_items_validate_references
  before insert or update of repair_id, supplier_id, company_id on public.repair_items
  for each row execute function public.validate_repair_item_references();

create or replace function public.validate_payment_references()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.repairs where id = new.repair_id and company_id = new.company_id
  ) then
    raise exception 'La reparación no pertenece a esta empresa';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_payments_validate_references on public.payments;
create trigger trg_payments_validate_references
  before insert or update of repair_id, company_id on public.payments
  for each row execute function public.validate_payment_references();

-- deliver_repair() ya es seguro (no es SECURITY DEFINER, así que su SELECT a
-- repairs pasa por RLS), pero se agrega igual como defensa en profundidad
-- por si en el futuro se inserta en deliveries desde otro lugar.
create or replace function public.validate_delivery_references()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.repairs where id = new.repair_id and company_id = new.company_id
  ) then
    raise exception 'La reparación no pertenece a esta empresa';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_deliveries_validate_references on public.deliveries;
create trigger trg_deliveries_validate_references
  before insert or update of repair_id, company_id on public.deliveries
  for each row execute function public.validate_delivery_references();

-- --------------------------------------------------------------------------
-- Capa 2: los recálculos filtran también por company_id (defensa adicional)
-- --------------------------------------------------------------------------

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

  update public.repairs r
  set total_amount = coalesce((
    select sum(ri.charged_amount)
    from public.repair_items ri
    where ri.repair_id = v_repair_id and ri.company_id = r.company_id
  ), 0) + r.profit_amount
  where r.id = v_repair_id;

  return null;
end;
$$;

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

  update public.repairs r
  set total_paid = coalesce((
    select sum(p.amount)
    from public.payments p
    where p.repair_id = v_repair_id and p.company_id = r.company_id
  ), 0)
  where r.id = v_repair_id;

  return null;
end;
$$;
