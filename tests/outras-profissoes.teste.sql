-- Teste da 124 num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/outras-profissoes.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create function auth.uid() returns uuid language sql stable as $$ select '00000000-0000-0000-0000-000000000009'::uuid $$; grant usage on schema auth, public to authenticated;
create function odo_robo(p uuid) returns boolean language sql stable as $$ select false $$; create function odo_par(p uuid) returns boolean language sql stable as $$ select true $$; create function odo_nao_provisoria() returns boolean language sql stable as $$ select true $$;
create table odo_perfis(user_id uuid primary key, nome text, prof text, cargo text, idade smallint, sexo text, uf text, cidade text, formacao text, situacao text, resumo text, foto text, softs jsonb default '[]', pos jsonb default '[]', cursos jsonb default '[]', exp jsonb default '[]', vis jsonb default '{"cidade":true}', aberto boolean default true, cadastro jsonb default '{}', portfolio jsonb default '[]', atualizado_em timestamptz default now());
create function odo_rede_ficha(p_user uuid) returns jsonb language sql stable security definer set search_path to '' as $$ select jsonb_build_object('prof', p.prof, 'cargo', p.cargo) from public.odo_perfis p where p.user_id = p_user $$;
create function odo_rede_profs(f_uf text default null, f_cidade text default null) returns table(id text) language sql as $$ select 'x' $$;
insert into odo_perfis(user_id,nome,prof,cadastro,aberto) values
 ('00000000-0000-0000-0000-000000000001','A','Dentista','{"outras":["Corporativo","Protético","Dentista","Hacker","Corporativo"],"ents":{"Corporativo":{"cargo":"Gerente de clínica","nv":{"x":"a"}}},"digital":"so"}',true),
 ('00000000-0000-0000-0000-000000000002','B','Protético','{}',true),('00000000-0000-0000-0000-000000000003','C','Protético','{"outras":"texto","ents":[1]}',true),('00000000-0000-0000-0000-000000000004','D','Dentista','{"outras":["ASB / TSB"]}',false);
\i supabase/migrations/124_odonto_outras_profissoes.sql
\i supabase/migrations/124_odonto_outras_profissoes.sql
create function ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
select ok(odo_rede_ficha('00000000-0000-0000-0000-000000000001')->'outras'='[{"p":"Corporativo","c":"Gerente de clínica"},{"p":"Protético"}]','ficha: outras profissões na ordem, com cargo, sem repetir nem inventar');
select ok(odo_rede_ficha('00000000-0000-0000-0000-000000000002')->'outras'='[]' and odo_rede_ficha('00000000-0000-0000-0000-000000000003')->'outras'='[]','sem outras ou com dado estranho: vazio');
set role authenticated; select ok((select count(*) from odo_rede_profs())=3 and (select count(*) from odo_rede_profs() where outras @> '[{"p":"Protético"}]' and funcao='so')=1,'lista mostra as outras; invisível continua invisível'); reset role;
select ok(not has_function_privilege('anon','odo_rede_profs(text,text)','execute') and has_function_privilege('authenticated','odo_rede_profs(text,text)','execute') and not has_function_privilege('authenticated','odo_perfil_outras(jsonb,text)','execute'),'permissões certas');
select 'TUDO PASSOU' as fim;
