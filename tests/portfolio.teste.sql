-- Teste da 116 num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/portfolio.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users(id uuid primary key); create schema storage;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('t.jwt',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text, primary key(bucket_id,name)); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
grant usage on schema auth, public, storage to anon, authenticated; grant select, insert, update, delete on storage.objects to anon, authenticated;
create table public.odo_perfis(user_id uuid primary key references auth.users, nome text, whats text, prof text, cargo text, uf text, cidade text, formacao text, situacao text, resumo text, softs jsonb default '[]', pos jsonb default '[]', cursos jsonb default '[]', exp jsonb default '[]', vis jsonb default '{"cidade":true,"empresas":false,"cursos":true}', aberto boolean default false);
alter table public.odo_perfis enable row level security; create policy dono on public.odo_perfis for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); grant select, update on public.odo_perfis to authenticated;
create table public.odo_rede_contatos(id uuid default gen_random_uuid(), tipo text, de_user uuid, para_user uuid, de_empresa uuid, status text);
create table public.robos(u uuid); create function public.odo_par(p uuid) returns boolean language sql stable security definer as $$ select not exists(select 1 from public.robos where u = p) $$;
create function public.odo_nao_provisoria() returns boolean language sql stable as $$ select not coalesce((auth.jwt()->>'is_anonymous')::boolean,false) $$;
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000'||n)::uuid $$;
create function public.cod(n int) returns text language sql immutable as $$ select 'P'||lpad((abs(hashtext(u(n)::text)) % 10000)::text,4,'0') $$;
-- 1 empresa · 2 candidata invisível · 3 curioso · 4 profissional visível · 5 provisória · 6 robô visível
insert into auth.users select u(g) from generate_series(1,6) g; insert into public.odo_perfis(user_id,nome,whats,prof,cargo,exp,aberto) select u(g),'Pessoa '||g,'1190000000'||g,'Protético','Ceramista','[{"cargo":"Ceramista","empresa":"Lab Segredo"}]',g in (4,6) from generate_series(1,6) g; insert into robos values(u(6));
\i supabase/migrations/116_odonto_portfolio.sql
\i supabase/migrations/116_odonto_portfolio.sql
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub',u(n),'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
create function public.sobe(n int, arq text) returns text language sql as $$ select erro(format('insert into storage.objects values(%L,%L)','odonto-portfolio',u(n)||'/'||arq)) $$;
create function public.ve(n int) returns bigint language sql as $$ select count(*) from storage.objects where bucket_id='odonto-portfolio' and name like u(n)||'/%' $$;
create function public.poe(n int) returns void language sql as $$ update public.odo_perfis set portfolio=jsonb_build_array(jsonb_build_object('t','f','p',u(n)||'/a.jpg','l','Coroa'),jsonb_build_object('t','v','p',u(n)||'/b.mp4','c',u(n)||'/b.jpg')) where user_id=u(n) $$;
select ok((select not public and file_size_limit=52428800 from storage.buckets where id='odonto-portfolio'),'pasta privada, até 50 MB por arquivo');
set role authenticated;
select sou(g), sobe(g,'a.jpg'), sobe(g,'b.mp4'), sobe(g,'b.jpg'), sobe(g,'solto.jpg'), poe(g) from generate_series(2,2) g; select sou(4),sobe(4,'a.jpg'),sobe(4,'b.mp4'),sobe(4,'b.jpg'),poe(4); select sou(6),sobe(6,'a.jpg'),poe(6);
select sou(2); select ok(ve(2)=4,'a dona vê os próprios arquivos'); select ok(sobe(4,'x.jpg') like '%row-level security%','não grava na pasta de outra pessoa');
delete from storage.objects where name like u(4)||'/%'; reset role; select ok(ve(4)=3,'não apaga arquivo de outra pessoa'); set role authenticated;
select sou(1); select ok(ve(2)=0,'empresa sem candidatura não vê quem está invisível'); select ok(odo_rede_portfolio(cod(2))='[]','nem pelo código');
select ok(ve(4)=3 and jsonb_array_length(odo_rede_portfolio(cod(4)))=2,'perfil visível: portfólio aparece'); select ok(ve(6)=0 and odo_rede_portfolio(cod(6))='[]','robô de teste não aparece para conta comum');
reset role; insert into odo_rede_contatos(tipo,de_user,para_user,status) values('vaga',u(2),u(1),'enviado'); set role authenticated;
select sou(1); select ok(ve(2)=3,'candidatou-se: a empresa vê o portfólio, mas não o arquivo solto'); select sou(3); select ok(ve(2)=0,'curioso continua sem ver');
reset role; select ok(jsonb_array_length(odo_rede_ficha(u(2))->'portfolio')=2 and odo_rede_ficha(u(2))::text !~ 'Pessoa|119000|Lab Segredo','ficha leva o portfólio e nada de nome, telefone ou empresa escondida');
update odo_rede_contatos set status='cancelado'; set role authenticated; select sou(1); select ok(ve(2)=0,'cancelou: a empresa deixa de ver');
reset role; update odo_rede_contatos set status='recusado'; update odo_perfis set vis=vis||'{"portfolio":false}' where user_id in (u(2),u(4)); select ok(odo_rede_ficha(u(2))->'portfolio'='[]','cadeado fechado: ficha sem portfólio'); set role authenticated;
select sou(1); select ok(ve(2)=0 and ve(4)=0 and odo_rede_portfolio(cod(4))='[]','cadeado fechado: ninguém abre os arquivos');
select ok(erro(format('select odo_rede_ficha(%L)',u(4))) like '%permission denied%','ficha interna continua fechada');
select sou(4); select ok(erro(format('update odo_perfis set portfolio=(select jsonb_agg(g) from generate_series(1,13) g) where user_id=%L',u(4))) like '%portfolio_tam%','no máximo 12 itens'); select ok(erro(format('update odo_perfis set portfolio=%L where user_id=%L','{}',u(4))) like '%portfolio_tam%','só aceita lista');
update odo_perfis set portfolio=jsonb_build_array(jsonb_build_object('t','f','p',u(2)||'/solto.jpg')) where user_id=u(4); select ok(ve(2)=0,'copiar o caminho de outra pessoa não abre o arquivo');
select count(sobe(4,'n'||g||'.jpg')) from generate_series(1,40) g; select ok(ve(4)<=30,'limite de arquivos na pasta');
select sou(5,true); select ok(sobe(5,'a.jpg') like '%row-level security%' and ve(4)=0,'conta provisória não grava nem vê');
set role anon; select sou(0); select ok(erro('select odo_rede_portfolio(''P0001'')') like '%permission denied%' and ve(4)=0,'sem login não vê nada');
\echo TUDO PASSOU
