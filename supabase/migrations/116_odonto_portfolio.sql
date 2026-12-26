-- 116 · Portfólio do profissional na Rede: fotos e vídeos dos trabalhos. Produto Ideali, para todos.
--   · até 12 itens por pessoa; pasta PRIVADA odonto-portfolio, cada um grava só na própria pasta (<conta>/...);
--   · quem vê: a própria pessoa; quem tem conta, se o perfil está visível na Rede; e a empresa para quem ela se candidatou;
--   · o cadeado vis.portfolio (ligado por padrão) esconde tudo. Robôs de teste continuam só para a master (odo_par, da 114).
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez.
-- Para desfazer: rodar de novo a odo_rede_ficha da 112, drop das funções odo_port_* e odo_rede_portfolio com as 3 regras do storage, e drop da coluna.
begin;
alter table public.odo_perfis add column if not exists portfolio jsonb not null default '[]'::jsonb; -- [{"t":"f|v","p":"conta/arquivo","c":"capa do vídeo","l":"legenda"}]
alter table public.odo_perfis drop constraint if exists odo_perfis_portfolio_tam;
alter table public.odo_perfis add constraint odo_perfis_portfolio_tam check (case when jsonb_typeof(portfolio) = 'array' then jsonb_array_length(portfolio) <= 12 else false end and pg_column_size(portfolio) < 12000);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('odonto-portfolio', 'odonto-portfolio', false, 52428800, array['image/jpeg','video/mp4','video/quicktime','video/webm','video/3gpp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- quem está usando agora pode abrir este arquivo?
create or replace function public.odo_port_ve(n text) returns boolean language sql stable security definer set search_path to '' as $$
  select auth.uid() is not null and (split_part(n,'/',1) = auth.uid()::text or (public.odo_nao_provisoria() and exists (
    select 1 from public.odo_perfis p
     where p.user_id::text = split_part(n,'/',1) and coalesce((p.vis->>'portfolio')::boolean, true)
       and exists (select 1 from jsonb_array_elements(p.portfolio) x where n in (x->>'p', x->>'c'))
       and ((p.aberto and public.odo_par(p.user_id)) or exists (select 1 from public.odo_rede_contatos c
             where (c.de_user = p.user_id and c.para_user = auth.uid() and c.de_empresa is null and c.status <> 'cancelado')
                or (c.para_user = p.user_id and c.de_user = auth.uid() and c.tipo = 'prof' and c.status = 'aceito')))))) $$;
-- pasta própria e com lugar: 12 itens com capa dão no máximo 24 arquivos; folga para trocar
create or replace function public.odo_port_grava(n text) returns boolean language sql stable security definer set search_path to '' as $$
  select auth.uid() is not null and public.odo_nao_provisoria() and split_part(n,'/',1) = auth.uid()::text
     and (select count(*) from storage.objects o where o.bucket_id = 'odonto-portfolio' and o.name like auth.uid()::text||'/%') < 30 $$;
revoke all on function public.odo_port_ve(text), public.odo_port_grava(text) from public, anon;
grant execute on function public.odo_port_ve(text), public.odo_port_grava(text) to authenticated;

drop policy if exists odonto_portfolio_ler on storage.objects;
create policy odonto_portfolio_ler on storage.objects for select to authenticated using (bucket_id = 'odonto-portfolio' and public.odo_port_ve(name));
drop policy if exists odonto_portfolio_gravar on storage.objects;
create policy odonto_portfolio_gravar on storage.objects for insert to authenticated with check (bucket_id = 'odonto-portfolio' and public.odo_port_grava(name));
drop policy if exists odonto_portfolio_apagar on storage.objects;
create policy odonto_portfolio_apagar on storage.objects for delete to authenticated using (bucket_id = 'odonto-portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- currículo do candidato: igual à 112, mais habilidades, situação do curso e portfólio. Continua sem nome, foto do rosto nem telefone.
create or replace function public.odo_rede_ficha(p_user uuid)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('prof', p.prof, 'cargo', p.cargo, 'uf', p.uf,
      'cidade', case when (p.vis->>'cidade')::boolean then p.cidade end,
      'formacao', p.formacao, 'situacao', p.situacao, 'resumo', p.resumo, 'softs', p.softs, 'pos', p.pos,
      'cursos', case when (p.vis->>'cursos')::boolean then p.cursos else '[]'::jsonb end,
      'exp', case when (p.vis->>'empresas')::boolean then p.exp
             else coalesce((select jsonb_agg(x - 'empresa') from jsonb_array_elements(case when jsonb_typeof(p.exp)='array' then p.exp else '[]'::jsonb end) x),'[]'::jsonb) end,
      'portfolio', case when coalesce((p.vis->>'portfolio')::boolean, true) then p.portfolio else '[]'::jsonb end)
    from public.odo_perfis p where p.user_id = p_user
$$;
revoke all on function public.odo_rede_ficha(uuid) from public, anon, authenticated;

-- portfólio de um profissional da lista da Rede (código P0000). Código repetido: não adivinha, devolve vazio.
create or replace function public.odo_rede_portfolio(p_id text) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then '[]'::jsonb else coalesce((
    select case when count(*) = 1 then (array_agg(case when coalesce((p.vis->>'portfolio')::boolean, true) then p.portfolio else '[]'::jsonb end))[1] end
      from public.odo_perfis p where p.aberto and public.odo_par(p.user_id) and 'P'||lpad((abs(hashtext(p.user_id::text)) % 10000)::text,4,'0') = p_id), '[]'::jsonb) end $$;
revoke all on function public.odo_rede_portfolio(text) from public, anon;
grant execute on function public.odo_rede_portfolio(text) to authenticated;
commit;
select 'ok: 116 pronta' as resultado;
