-- =====================================================================
-- 108 · Ideali CAD · Comprovante de pagamento salvo de verdade.
-- O comprovante anexado ao pagamento (JPG, PNG ou PDF, até 10 MB) sobe
-- para o bucket PRIVADO "comprovantes", na pasta do próprio cadista
-- (<user_id>/pagamentos/<pagamento>.<ext>), aberto só por URL assinada.
-- A chave fica na coluna pagamentos.comprovante_key (criada na 002).
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovantes', 'comprovantes', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

drop policy if exists comprovantes_ler on storage.objects;
create policy comprovantes_ler on storage.objects for select to authenticated
  using (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists comprovantes_gravar on storage.objects;
create policy comprovantes_gravar on storage.objects for insert to authenticated
  with check (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists comprovantes_trocar on storage.objects;
create policy comprovantes_trocar on storage.objects for update to authenticated
  using (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists comprovantes_apagar on storage.objects;
create policy comprovantes_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
