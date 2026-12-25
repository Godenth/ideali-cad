-- 114 · Robôs de teste da Rede (Odonto), visíveis SÓ para a conta master.
--   · conta comum nunca vê robô: nem na Rede, nem na página do site, nem na contagem;
--   · robô só vê outros robôs e a conta master: não alcança a empresa nem o perfil de ninguém mais;
--   · as funções da Rede são ajustadas em cima da versão que está no banco; se alguma estiver diferente do esperado, nada muda.
-- Para apagar todos os robôs:  delete from auth.users where id in (select user_id from public.odo_robos);
begin;
create table if not exists public.odo_robos (user_id uuid primary key references auth.users(id) on delete cascade, criado_em timestamptz not null default now());
alter table public.odo_robos enable row level security;
revoke all on public.odo_robos from public, anon, authenticated;

create or replace function public.odo_robo(p uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.odo_robos r where r.user_id = p) $$;
-- quem está usando agora pode ver a conta p na Rede?
create or replace function public.odo_par(p uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select case when public.odo_robo(auth.uid()) then public.odo_robo(p) or exists (select 1 from public.admins a where a.user_id = p)
              else not public.odo_robo(p) or exists (select 1 from public.admins a where a.user_id = auth.uid()) end $$;
create or replace function public.odo_sou_robo() returns boolean language sql stable security definer set search_path to '' as $$ select public.odo_robo(auth.uid()) $$;
-- códigos dos robôs, para a etiqueta: só a master recebe
create or replace function public.odo_rede_robos() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when exists (select 1 from public.admins a where a.user_id = auth.uid()) then jsonb_build_object(
    'prof', coalesce((select jsonb_agg('P'||lpad((abs(hashtext(r.user_id::text)) % 10000)::text,4,'0')) from public.odo_robos r),'[]'::jsonb),
    'emp', coalesce((select jsonb_agg('E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0')) from public.odo_empresas e join public.odo_robos r on r.user_id = e.user_id),'[]'::jsonb),
    'fila', coalesce((select jsonb_agg(e.id) from public.odo_empresas e join public.odo_robos r on r.user_id = e.user_id),'[]'::jsonb),
    'vagas', coalesce((select jsonb_agg('VG'||md5(e.id::text||':'||(v->>'id'))) from public.odo_empresas e join public.odo_robos r on r.user_id = e.user_id
        cross join lateral jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v where coalesce(v->>'id','') <> ''),'[]'::jsonb),
    'cont', coalesce((select jsonb_agg(c.id) from public.odo_rede_contatos c where auth.uid() in (c.de_user, c.para_user)
        and public.odo_robo(case when c.de_user = auth.uid() then c.para_user else c.de_user end)),'[]'::jsonb)) end $$;
revoke all on function public.odo_robo(uuid), public.odo_par(uuid), public.odo_sou_robo(), public.odo_rede_robos() from public, anon, authenticated;
grant execute on function public.odo_sou_robo(), public.odo_rede_robos() to authenticated;
-- odo_rede_profs e as outras são "security definer": rodam como dono e enxergam odo_par sem liberar para as contas

do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.odo_rede_vagas()','where auth.uid() is not null and public.odo_nao_provisoria()','where auth.uid() is not null and public.odo_par(e.user_id) and public.odo_nao_provisoria()'),
    ('public.odo_rede_empresas()','where auth.uid() is not null and e.user_id <> auth.uid()','where auth.uid() is not null and public.odo_par(e.user_id) and e.user_id <> auth.uid()'),
    ('public.odo_rede_profs(text,text)','where p.aberto and auth.uid() is not null','where p.aberto and public.odo_par(p.user_id) and auth.uid() is not null'),
    ('public.odo_rede_selos()','where public.odo_emp_selo(e.id)','where public.odo_par(e.user_id) and public.odo_emp_selo(e.id)'),
    ('public.odo_rede_selos()','<> '''' and public.odo_emp_selo(e.id)','<> '''' and public.odo_par(e.user_id) and public.odo_emp_selo(e.id)'),
    ('public.odo_empresa_perfil(text)','or (p_id <> ''eu'' and','or (p_id <> ''eu'' and public.odo_par(e.user_id) and'),
    ('public.odo_rede_pede(text,text)','where p.aberto and ''P''','where p.aberto and public.odo_par(p.user_id) and ''P'''),
    ('public.odo_rede_pede(text,text)','where ''E''||lpad','where public.odo_par(e.user_id) and ''E''||lpad'),
    ('public.odo_rede_pede(text,text)','if alvo_user is null then','if alvo_user is null or not public.odo_par(alvo_user) then'),
    ('public.odo_lab_busca(integer)','where e.codigo = p_codigo','where public.odo_par(e.user_id) and e.codigo = p_codigo'),
    ('public.odo_home_cartoes()','where p.aberto','where p.aberto and not public.odo_robo(p.user_id)'),
    ('public.odo_home_cartoes()','where e.tipo <> ''auto''','where e.tipo <> ''auto'' and not public.odo_robo(e.user_id)'),
    ('public.odo_home_lista()','from public.odo_perfis p)','from public.odo_perfis p where not public.odo_robo(p.user_id))'),
    ('public.odo_home_lista()','from public.odo_empresas e)','from public.odo_empresas e where not public.odo_robo(e.user_id))'),
    ('public.odo_mapa_publico()','n from public.odo_perfis)','n from public.odo_perfis where not public.odo_robo(user_id))'),
    ('public.odo_mapa_publico()','n from public.odo_empresas)','n from public.odo_empresas where not public.odo_robo(user_id))'),
    ('public.odo_mapa_publico()','select uf from public.odo_perfis union','select uf from public.odo_perfis where not public.odo_robo(user_id) union'),
    ('public.odo_mapa_publico()','select uf from public.odo_empresas union','select uf from public.odo_empresas where not public.odo_robo(user_id) union')
  ) x(f, de, para) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.para in d) > 0 then continue; end if;
    if (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 then raise exception 'A função % está diferente do esperado. Nada foi mudado.', r.f; end if;
    execute replace(d, r.de, r.para);
  end loop;
end $do$;
commit;
select 'ok: 114 pronta' as resultado;
