-- ============================================================================
-- SERVIX — Suscripciones (Fase 6): lectura del historial/auditoría.
--
-- subscription_events ya guarda quién hizo cada cambio (changed_by = uuid de
-- auth.users), pero esa tabla no tiene el email a mano y auth.users no es
-- legible por el rol authenticated (ni por RLS: es un esquema de Supabase,
-- no expone políticas propias). Por eso esta función de lectura sí es
-- SECURITY DEFINER — mismo motivo que is_platform_admin(): necesita ver algo
-- que el llamador no puede ver directamente por su cuenta — pero el propio
-- código sigue exigiendo is_platform_admin() antes de devolver una fila.
-- ============================================================================

create or replace function public.admin_list_subscription_events(p_company_id uuid)
returns table (
  id uuid,
  action text,
  previous_status text,
  new_status text,
  reason text,
  metadata jsonb,
  created_at timestamptz,
  changed_by_email text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  return query
    select e.id, e.action, e.previous_status, e.new_status, e.reason, e.metadata, e.created_at, u.email
    from public.subscription_events e
    left join auth.users u on u.id = e.changed_by
    where e.company_id = p_company_id
    order by e.created_at desc;
end;
$$;

grant execute on function public.admin_list_subscription_events(uuid) to authenticated;
