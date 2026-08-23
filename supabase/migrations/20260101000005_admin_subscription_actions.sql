-- ============================================================================
-- SERVIX — Suscripciones (Fase 4): acciones manuales del platform admin.
--
-- Una función por acción (mismo patrón que deliver_repair): ninguna es
-- SECURITY DEFINER — corren con los permisos del que llama, así que además
-- del chequeo explícito de is_platform_admin(), la política RLS de
-- subscriptions/subscription_events vuelve a validar lo mismo por su cuenta
-- (defensa en profundidad, no un único punto de falla).
--
-- Cada acción actualiza subscriptions y registra el cambio en
-- subscription_events dentro de la misma función — una sola llamada RPC,
-- una sola transacción implícita.
-- ============================================================================

create or replace function public.log_subscription_event(
  p_company_id uuid,
  p_action text,
  p_previous_status text,
  p_new_status text,
  p_reason text,
  p_metadata jsonb
)
returns void
language plpgsql
as $$
begin
  insert into public.subscription_events (company_id, subscription_id, action, previous_status, new_status, changed_by, reason, metadata)
  select p_company_id, s.id, p_action, p_previous_status, p_new_status, auth.uid(), p_reason, p_metadata
  from public.subscriptions s
  where s.company_id = p_company_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- Activar (o reactivar) con fechas explícitas.
-- ----------------------------------------------------------------------------
create or replace function public.admin_activate_subscription(
  p_company_id uuid,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select status into v_previous from public.subscriptions where company_id = p_company_id;
  if v_previous is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions
  set status = 'ACTIVE', current_period_start = p_period_start, current_period_end = p_period_end
  where company_id = p_company_id;

  perform public.log_subscription_event(
    p_company_id, 'activated', v_previous, 'ACTIVE', p_reason,
    jsonb_build_object('current_period_start', p_period_start, 'current_period_end', p_period_end)
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Suspender.
-- ----------------------------------------------------------------------------
create or replace function public.admin_suspend_subscription(
  p_company_id uuid,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select status into v_previous from public.subscriptions where company_id = p_company_id;
  if v_previous is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions set status = 'SUSPENDED', suspended_at = now() where company_id = p_company_id;

  perform public.log_subscription_event(p_company_id, 'suspended', v_previous, 'SUSPENDED', p_reason, null);
end;
$$;

-- ----------------------------------------------------------------------------
-- Cancelar.
-- ----------------------------------------------------------------------------
create or replace function public.admin_cancel_subscription(
  p_company_id uuid,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select status into v_previous from public.subscriptions where company_id = p_company_id;
  if v_previous is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions set status = 'CANCELLED', cancelled_at = now() where company_id = p_company_id;

  perform public.log_subscription_event(p_company_id, 'cancelled', v_previous, 'CANCELLED', p_reason, null);
end;
$$;

-- ----------------------------------------------------------------------------
-- Iniciar/reiniciar período de prueba.
-- ----------------------------------------------------------------------------
create or replace function public.admin_restart_trial(
  p_company_id uuid,
  p_trial_ends_at timestamptz,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select status into v_previous from public.subscriptions where company_id = p_company_id;
  if v_previous is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions set status = 'TRIAL', trial_ends_at = p_trial_ends_at where company_id = p_company_id;

  perform public.log_subscription_event(
    p_company_id, 'trial_started', v_previous, 'TRIAL', p_reason,
    jsonb_build_object('trial_ends_at', p_trial_ends_at)
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Cambiar estado directamente (escape hatch genérico — por ejemplo, marcar
-- PAST_DUE manualmente, algo que no tiene un flujo dedicado propio).
-- ----------------------------------------------------------------------------
create or replace function public.admin_change_subscription_status(
  p_company_id uuid,
  p_new_status text,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  if p_new_status not in ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED') then
    raise exception 'Estado inválido';
  end if;

  select status into v_previous from public.subscriptions where company_id = p_company_id;
  if v_previous is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions
  set
    status = p_new_status,
    suspended_at = case when p_new_status = 'SUSPENDED' then now() else suspended_at end,
    cancelled_at = case when p_new_status = 'CANCELLED' then now() else cancelled_at end
  where company_id = p_company_id;

  perform public.log_subscription_event(p_company_id, 'status_changed', v_previous, p_new_status, p_reason, null);
end;
$$;

-- ----------------------------------------------------------------------------
-- Cambiar solo la fecha de vencimiento (sin tocar el estado) — para extender
-- o corregir un período ya activo.
-- ----------------------------------------------------------------------------
create or replace function public.admin_change_period_end(
  p_company_id uuid,
  p_new_period_end timestamptz,
  p_reason text default null
)
returns void
language plpgsql
as $$
declare
  v_previous_end timestamptz;
  v_status text;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select current_period_end, status into v_previous_end, v_status
  from public.subscriptions where company_id = p_company_id;

  if v_status is null then
    raise exception 'La empresa no tiene una suscripción';
  end if;

  update public.subscriptions set current_period_end = p_new_period_end where company_id = p_company_id;

  perform public.log_subscription_event(
    p_company_id, 'period_changed', v_status, v_status, p_reason,
    jsonb_build_object('previous_period_end', v_previous_end, 'new_period_end', p_new_period_end)
  );
end;
$$;

grant execute on function public.admin_activate_subscription(uuid, timestamptz, timestamptz, text) to authenticated;
grant execute on function public.admin_suspend_subscription(uuid, text) to authenticated;
grant execute on function public.admin_cancel_subscription(uuid, text) to authenticated;
grant execute on function public.admin_restart_trial(uuid, timestamptz, text) to authenticated;
grant execute on function public.admin_change_subscription_status(uuid, text, text) to authenticated;
grant execute on function public.admin_change_period_end(uuid, timestamptz, text) to authenticated;
