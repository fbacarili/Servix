-- ============================================================================
-- SERVIX — Fase 7: registrar entrega (transición de estado + fila en
-- deliveries dentro de una sola transacción implícita).
-- ============================================================================

-- No es SECURITY DEFINER: corre con los permisos del usuario que llama, así
-- que sigue pasando por RLS normalmente (defensa en profundidad). La
-- validación de la transición de estado la sigue haciendo el trigger
-- validate_repair_status_transition ya existente — si la transición no es
-- válida, la función completa falla y no queda ningún registro huérfano.
create or replace function public.deliver_repair(
  p_repair_id uuid,
  p_delivery_type text,
  p_delivered_at timestamptz,
  p_notes text
)
returns uuid
language plpgsql
as $$
declare
  v_repair public.repairs%rowtype;
  v_target_status text;
  v_delivery_id uuid;
begin
  select * into v_repair from public.repairs where id = p_repair_id;

  if v_repair.id is null then
    raise exception 'Reparación no encontrada';
  end if;

  if p_delivery_type = 'retirado_reparado' then
    v_target_status := 'retirado_y_reparado';
  elsif p_delivery_type = 'retirado_sin_reparacion' then
    v_target_status := 'retirado_sin_reparacion';
  else
    raise exception 'Tipo de entrega inválido';
  end if;

  update public.repairs set status = v_target_status where id = p_repair_id;

  insert into public.deliveries (
    repair_id, company_id, delivery_type, delivered_at, delivered_by,
    total_amount, total_paid, balance, notes
  ) values (
    p_repair_id, v_repair.company_id, p_delivery_type, p_delivered_at, auth.uid(),
    v_repair.total_amount, v_repair.total_paid, v_repair.balance, p_notes
  )
  returning id into v_delivery_id;

  return v_delivery_id;
end;
$$;

grant execute on function public.deliver_repair(uuid, text, timestamptz, text) to authenticated;
