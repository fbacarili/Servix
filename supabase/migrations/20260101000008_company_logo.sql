-- ============================================================================
-- SERVIX — Logo de la empresa (para el ticket de ingreso y el comprobante
-- de entrega).
--
-- companies.logo_url ya existía desde el schema inicial (20260101000001),
-- pero nunca se llegó a usar — esta migración solo agrega el storage donde
-- vivir. Se guarda en Supabase Storage (bucket público de solo lectura: el
-- logo no es información sensible, ya se imprime en papel para el cliente)
-- en vez de como base64 en la tabla — así el HTML de los comprobantes no
-- crece con cada logo y el navegador puede cachear la imagen por su URL. La
-- ruta usa company_id como "carpeta" para poder scopear los permisos de
-- escritura por empresa con las mismas políticas de storage.objects.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('company-logos', 'company-logos', true)
on conflict (id) do nothing;

create policy "company_logos_public_read" on storage.objects
  for select using (bucket_id = 'company-logos');

-- Solo un admin de la empresa dueña de la carpeta puede subir/reemplazar/
-- borrar su logo (mismo criterio que companies_update_own: la sección
-- Configuración es de administrador — ver 20260101000007_team_roles.sql).
create policy "company_logos_admin_insert" on storage.objects
  for insert with check (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
    and public.is_company_admin()
  );

create policy "company_logos_admin_update" on storage.objects
  for update using (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
    and public.is_company_admin()
  )
  with check (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
    and public.is_company_admin()
  );

create policy "company_logos_admin_delete" on storage.objects
  for delete using (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
    and public.is_company_admin()
  );
