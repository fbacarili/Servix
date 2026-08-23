-- ============================================================================
-- SERVIX — Rol elegible al invitar (administrador/técnico) + permisos.
--
-- El campo profiles.role / company_invites.role ya existía desde el schema
-- inicial (con su CHECK 'admin'/'technician' y accept_company_invite() ya
-- usando v_invite.role), pero nunca se pudo elegir: la invitación siempre
-- mandaba 'technician' y, en la práctica, ambos roles tenían los mismos
-- permisos. Ahora que un técnico va a tener un alcance real y más chico
-- (solo reparaciones), hace falta:
--   1) poder elegir el rol al invitar (cambio de app, no de esquema),
--   2) que ese límite de permisos no dependa solo de ocultar botones en la
--      UI — reforzarlo con RLS (mismo criterio que "no confiar en el
--      frontend" ya aplicado en las suscripciones).
-- ============================================================================

-- Resuelve si el usuario autenticado es 'admin' dentro de SU propia empresa.
-- SECURITY DEFINER + search_path fijo: mismo patrón que get_my_company_id()
-- (evita recursión de RLS sobre profiles).
create or replace function public.is_company_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- Evitar que un usuario se autoasigne el rol admin actualizando su propia
-- fila. Antes de esta migración este trigger solo protegía company_id — se
-- amplía su chequeo (mismo trigger, no se crea uno nuevo) porque ahora el
-- rol también es una frontera de permisos real, no solo una etiqueta.
-- Si en el futuro se necesita que un admin cambie el rol de OTRO miembro,
-- eso tiene que hacerse con una función SECURITY DEFINER dedicada (mismo
-- criterio que los admin_* de suscripciones), nunca con un UPDATE directo.
-- ----------------------------------------------------------------------------
create or replace function public.prevent_profile_company_change()
returns trigger
language plpgsql
as $$
begin
  if new.company_id is distinct from old.company_id then
    raise exception 'No se puede modificar la empresa asociada al perfil';
  end if;
  if new.role is distinct from old.role then
    raise exception 'No se puede modificar el rol del propio perfil';
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- company_invites: invitar y cancelar invitaciones queda solo para admins de
-- la empresa (antes cualquier miembro podía). La lectura de invitaciones
-- pendientes se deja como estaba: no es información sensible.
-- ----------------------------------------------------------------------------
drop policy "invites_insert_own_company" on public.company_invites;
create policy "invites_insert_own_company" on public.company_invites
  for insert with check (company_id = public.get_my_company_id() and public.is_company_admin());

drop policy "invites_delete_own_company" on public.company_invites;
create policy "invites_delete_own_company" on public.company_invites
  for delete using (company_id = public.get_my_company_id() and public.is_company_admin());

-- ----------------------------------------------------------------------------
-- suppliers: gestionar proveedores (alta/edición/baja) queda para admins.
-- La lectura se deja abierta a toda la empresa: un técnico necesita poder
-- elegir un proveedor existente al cargar un repuesto en una reparación.
-- ----------------------------------------------------------------------------
drop policy "suppliers_insert_own_company" on public.suppliers;
create policy "suppliers_insert_own_company" on public.suppliers
  for insert with check (company_id = public.get_my_company_id() and public.is_company_admin());

drop policy "suppliers_update_own_company" on public.suppliers;
create policy "suppliers_update_own_company" on public.suppliers
  for update using (company_id = public.get_my_company_id() and public.is_company_admin())
  with check (company_id = public.get_my_company_id() and public.is_company_admin());

drop policy "suppliers_delete_own_company" on public.suppliers;
create policy "suppliers_delete_own_company" on public.suppliers
  for delete using (company_id = public.get_my_company_id() and public.is_company_admin());

-- ----------------------------------------------------------------------------
-- companies: editar los datos/configuración de la empresa (sección
-- Configuración) queda para admins. La lectura no cambia.
-- ----------------------------------------------------------------------------
drop policy "companies_update_own" on public.companies;
create policy "companies_update_own" on public.companies
  for update using (id = public.get_my_company_id() and public.is_company_admin())
  with check (id = public.get_my_company_id() and public.is_company_admin());
