-- Teste da 120 (mural) num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/mural.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users(id uuid primary key); create schema storage;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('t.jwt',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text, created_at timestamptz default clock_timestamp(), primary key(bucket_id,name)); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
grant usage on schema auth, public, storage to anon, authenticated; grant select, insert, update, delete on storage.objects to anon, authenticated;
create table public.odo_perfis(user_id uuid primary key references auth.users, nome text, whats text, prof text, cargo text, uf text, cidade text, formacao text, situacao text, resumo text, softs jsonb default '[]', pos jsonb default '[]', cursos jsonb default '[]', exp jsonb default '[]', vis jsonb default '{"cidade":true,"empresas":false,"cursos":true}', aberto boolean default false);
alter table public.odo_perfis enable row level security; create policy dono on public.odo_perfis for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); grant select, update on public.odo_perfis to authenticated;
create table public.odo_rede_contatos(id uuid default gen_random_uuid(), tipo text, de_user uuid, para_user uuid, de_empresa uuid, status text);
create table public.robos(u uuid); create function public.odo_par(p uuid) returns boolean language sql stable security definer as $$ select not exists(select 1 from public.robos where u = p) $$;
create function public.odo_nao_provisoria() returns boolean language sql stable as $$ select not coalesce((auth.jwt()->>'is_anonymous')::boolean,false) $$;
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000'||n)::uuid $$;
create function public.cod(n int) returns text language sql immutable as $$ select 'P'||lpad((abs(hashtext(u(n)::text)) % 10000)::text,4,'0') $$;
create function public.admin_seguro() returns boolean language sql stable as $$ select auth.uid() = '00000000-0000-0000-0000-000000000009'::uuid $$;
insert into auth.users select u(g) from generate_series(1,9) g; insert into public.odo_perfis(user_id,nome,whats,prof,cargo,cidade,uf,aberto) select u(g),'Pessoa '||g,'1190000000'||g,'Protético','Ceramista','Niterói','RJ',g<>3 from generate_series(1,9) g; insert into robos values(u(6));
\i supabase/migrations/116_odonto_portfolio.sql
\i supabase/migrations/120_odonto_mural.sql
\i supabase/migrations/120_odonto_mural.sql
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub',u(n),'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
-- 1 com 7 trabalhos, 2 com 1 (mais novo), 3 invisível, 4 portfólio escondido, 6 robô
create function public.poe(n int, k int, h int) returns void language plpgsql as $$ begin insert into storage.objects select 'odonto-portfolio',u(n)||'/a'||g||'.jpg',now()-make_interval(hours=>h+g) from generate_series(1,k) g; update odo_perfis set portfolio=(select jsonb_agg(jsonb_build_object('t','f','p',u(n)||'/a'||g||'.jpg','l','Trabalho '||g)) from generate_series(1,k) g) where user_id=u(n); end $$;
select poe(1,7,10), poe(2,1,1), poe(3,1,1), poe(4,1,1), poe(6,1,1); update odo_perfis set vis=vis||'{"portfolio":false}' where user_id=u(4); update odo_perfis set vis=vis||'{"nome":true}' where user_id=u(2);
update odo_perfis set portfolio=portfolio||jsonb_build_array(jsonb_build_object('t','f','p',u(3)||'/a1.jpg'),jsonb_build_object('t','f','p',u(2)||'/sumiu.jpg')) where user_id=u(2);
set role authenticated; select sou(5); select ok((select string_agg(x->>'id',',') from jsonb_array_elements(odo_rede_mural()) x)=cod(2)||','||cod(1),'só visíveis, mais novo primeiro; sem invisível, escondido nem robô');
select ok(jsonb_array_length(odo_rede_mural()->1->'itens')=5 and odo_rede_mural()->1->>'n'='7' and odo_rede_mural()->1->'itens'->0->>'l'='Trabalho 1','uma publicação por pessoa, com os 5 mais novos');
select ok(jsonb_array_length(odo_rede_mural()->0->'itens')=1,'arquivo de outra pessoa ou que sumiu não entra'); select ok(odo_rede_mural()->0->>'nome'='Pessoa 2' and odo_rede_mural()->1->'nome'='null' and odo_rede_mural()::text !~ '119000','nome só com permissão, telefone nunca');
select ok(odo_rede_denuncia(u(2)||'/a1.jpg'),'denuncia aceita'); select ok(jsonb_array_length(odo_rede_mural())=1,'denunciou: some para quem denunciou'); select ok(not odo_rede_denuncia(u(3)||'/a1.jpg') and not odo_rede_denuncia('x'),'não denuncia o que não pode ver'); select ok(erro('select * from odo_rede_denuncias') like '%permission denied%','tabela fechada');
select sou(7); select ok(jsonb_array_length(odo_rede_mural())=2,'uma denúncia não tira de todos'); select odo_rede_denuncia(u(2)||'/a1.jpg'); select sou(8); select odo_rede_denuncia(u(2)||'/a1.jpg'); select sou(4); select ok(jsonb_array_length(odo_rede_mural())=1,'três contas: sai para todos');
select sou(1); select ok(not odo_rede_denuncia(u(1)||'/a1.jpg') and (odo_rede_mural()->0->>'eu')='true','não denuncia a si mesmo e se vê no mural'); select sou(9); select odo_rede_denuncia(u(1)||'/a1.jpg'); select sou(4); select ok(odo_rede_mural()->0->>'n'='6' and odo_rede_mural()->0->'itens'->0->>'l'='Trabalho 2','master tira na hora, só aquela foto');
select sou(5,true); select ok(odo_rede_mural()='[]','conta provisória não vê'); set role anon; select ok(erro('select odo_rede_mural()') like '%permission denied%','sem login não chama');
\echo TUDO PASSOU
