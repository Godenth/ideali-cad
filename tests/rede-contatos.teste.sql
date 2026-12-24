-- Teste da 112 num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/rede-contatos.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users(id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('t.jwt',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
create table public.odo_perfis(user_id uuid primary key references auth.users on delete cascade, nome text, whats text, prof text, cargo text, uf text, cidade text, formacao text, resumo text, softs jsonb default '[]', cursos jsonb default '[]', exp jsonb default '[]', vis jsonb default '{"nome":false,"cidade":true,"cursos":true,"empresas":false}', aberto boolean not null default true);
create table public.odo_empresas(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, tipo text, nome text, uf text, cidade text, dados jsonb default '{}', perfil jsonb default '{}');
create table public.odo_membros(user_id uuid, dono_id uuid, ativo boolean);
create function public.odo_conta() returns uuid language sql stable security definer set search_path to '' as $$ select coalesce((select m.dono_id from public.odo_membros m where m.user_id = auth.uid() and m.ativo limit 1), auth.uid()) $$;
create function public.odo_nao_provisoria() returns boolean language sql stable as $$ select not coalesce((auth.jwt()->>'is_anonymous')::boolean,false) $$;
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||g)::uuid from generate_series(1,6) g;
-- 1 dona da clínica · 2 candidata · 3 funcionário da 1 · 4 curioso · 5 sem perfil · 6 provisória
insert into public.odo_perfis(user_id,nome,whats,prof,cargo,uf,cidade,exp) values
 ('00000000-0000-0000-0000-000000000001','Dona Teste','11911110000','Dentista','','RJ','Rio de Janeiro','[]'),
 ('00000000-0000-0000-0000-000000000002','Candidata Teste','11922220000','Protético','Cadista','SP','Campinas','[{"cargo":"Cadista","empresa":"Lab Segredo"}]'),
 ('00000000-0000-0000-0000-000000000003','Func Teste','11933330000','Corporativo','Recepção','RJ','Rio de Janeiro','[]'),
 ('00000000-0000-0000-0000-000000000004','Curioso Teste','11944440000','Dentista','','SP','Santos','[]');
insert into public.odo_membros values ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001',true);
insert into public.odo_empresas(user_id,tipo,nome,uf,cidade,dados,perfil) values ('00000000-0000-0000-0000-000000000001','clinica','Clinica Sigilosa','RJ','Rio de Janeiro','{"vagas":[{"id":"nv_1","cargo":"Cadista","area":"Protético","det":"CLT","conf":false},{"id":"nv_2","cargo":"TSB","area":"ASB / TSB","det":"PJ","conf":true}]}','{"whats":"11900000000"}');
\i supabase/migrations/112_odonto_rede_contatos.sql
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub','00000000-0000-0000-0000-00000000000'||n,'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
set role authenticated;
select sou(2);
select ok((select count(*) from odo_rede_vagas())=2,'outra conta vê as 2 vagas');
select ok((select empresa is null and empresa_id is null and tipo='clinica' from odo_rede_vagas() where conf),'confidencial sai sem nome nem código');
select ok((select odo_rede_vagas::text from odo_rede_vagas() where conf) not like '%Sigilosa%','nem escondido no meio dos dados');
select ok(jsonb_array_length(odo_empresa_perfil((select empresa_id from odo_rede_vagas() where not conf))->'vagas')=1,'página da empresa não mostra a confidencial para outra conta');
select sou(3); select ok((select count(*) from odo_rede_vagas())=0,'funcionário não vê a própria empresa na lista geral');
select ok(jsonb_array_length(odo_empresa_perfil('eu')->'vagas')=2,'a própria empresa vê as duas');
select sou(2);
select ok(erro('select * from odo_rede_contatos') like '%permission denied%','tabela fechada para leitura direta');
select ok(erro($$insert into odo_rede_contatos(tipo,de_user,para_user) values('prof','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004')$$) like '%permission denied%','e para gravação direta');
select ok(erro($$select odo_rede_ficha('00000000-0000-0000-0000-000000000004')$$) like '%permission denied%','ficha interna fechada');
select odo_rede_pede('vaga',(select id from odo_rede_vagas() where conf)) as c1 \gset
select ok(erro(format('select odo_rede_pede(%L,%L)','vaga',(select id from odo_rede_vagas() where conf)))='REDE_JA_ENVIADO','não repete o mesmo interesse');
select ok(odo_rede_meus_contatos()::text !~ 'Sigilosa|Dona|E\d{5}|1190000|1191111','candidata não descobre a empresa confidencial antes do aceite');
select ok(not odo_rede_responde(:'c1',true),'quem enviou não aceita por conta própria');
select sou(4); select ok(jsonb_array_length(odo_rede_meus_contatos())=0 and not odo_rede_responde(:'c1',true) and not odo_rede_desfaz(:'c1'),'outra conta não vê, não aceita e não cancela');
select sou(3); select ok(jsonb_array_length(odo_rede_meus_contatos())=0 and not odo_rede_responde(:'c1',true),'funcionário não vê os interessados');
select sou(1); select ok(odo_rede_meus_contatos()->0->'ficha'->>'cargo'='Cadista' and odo_rede_meus_contatos()::text !~ 'Candidata|1192222|Lab Segredo','empresa vê o currículo sem nome, telefone nem empresa escondida');
select ok(odo_rede_responde(:'c1',true),'empresa aceita');
select ok(odo_rede_meus_contatos()->0->'contato'->>'whats'='11922220000','aceito: empresa recebe o WhatsApp');
select ok(not odo_rede_responde(:'c1',false),'não muda a resposta depois');
select sou(2); select ok(odo_rede_meus_contatos()->0->'empresa'->>'nome'='Clinica Sigilosa' and odo_rede_meus_contatos()->0->'contato'->>'whats'='11900000000' and (odo_rede_meus_contatos()->0->>'novo')::boolean,'aceito: candidata descobre a empresa e recebe o aviso');
select odo_rede_visto(); select ok(not (odo_rede_meus_contatos()->0->>'novo')::boolean,'aviso some depois de visto');
reset role; select 'P'||lpad((abs(hashtext('00000000-0000-0000-0000-000000000002')) % 10000)::text,4,'0') p2, 'P'||lpad((abs(hashtext('00000000-0000-0000-0000-000000000004')) % 10000)::text,4,'0') p4, 'E'||lpad((abs(hashtext(id::text)) % 100000)::text,5,'0') e1 from odo_empresas \gset
set role authenticated;
select sou(2); select ok(erro(format('select odo_rede_pede(%L,%L)','prof',:'p4'))='REDE_SEM_EMPRESA','só empresa chama profissional');
select sou(1); select odo_rede_pede('prof',:'p2') c2 \gset
select ok(odo_rede_meus_contatos()::text !~ '"nome": "Candidata Teste".*"tipo": "prof"' ,'pedido enviado');
select sou(2); select ok(odo_rede_meus_contatos()->0->'empresa'->>'nome'='Clinica Sigilosa' and jsonb_typeof(odo_rede_meus_contatos()->0->'contato')='null','profissional vê qual empresa é, sem telefone antes do aceite');
select ok(odo_rede_responde(:'c2',false),'profissional recusa');
select sou(1); select ok(jsonb_typeof((select x->'contato' from jsonb_array_elements(odo_rede_meus_contatos()) x where x->>'id'=:'c2'))='null','recusado: nada de nome ou telefone');
select ok(erro(format('select odo_rede_pede(%L,%L)','prof',:'p2'))='REDE_JA_ENVIADO','recusado: a empresa não insiste');
reset role; update odo_perfis set aberto=false where nome='Curioso Teste'; set role authenticated;
select ok(erro(format('select odo_rede_pede(%L,%L)','prof',:'p4'))='REDE_NAO_ACHEI','perfil invisível não recebe pedido');
select ok(erro(format('select odo_rede_pede(%L,%L)','empresa',:'e1'))='REDE_PROPRIO','não pede contato para si');
select sou(4); select odo_rede_pede('empresa',:'e1') c3 \gset
select ok(odo_rede_desfaz(:'c3'),'cancela o que enviou'); select ok(jsonb_array_length(odo_rede_meus_contatos())=0,'cancelar some para quem enviou');
select sou(1); select ok(not odo_rede_responde(:'c3',true),'cancelado não pode ser aceito');
select sou(5); select ok(erro(format('select odo_rede_pede(%L,%L)','empresa',:'e1'))='REDE_SEM_PERFIL','sem perfil não envia');
select sou(6,true); select ok(erro(format('select odo_rede_pede(%L,%L)','empresa',:'e1'))='REDE_ENTRAR' and (select count(*) from odo_rede_vagas())=0,'conta provisória não vê nem envia');
reset role; insert into odo_rede_contatos(tipo,de_user,para_user,status) select 'prof','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000003','cancelado' from generate_series(1,19); set role authenticated;
select sou(4); select ok(erro(format('select odo_rede_pede(%L,%L)','empresa',:'e1'))='REDE_LIMITE','limite de 20 por dia, contando os cancelados');
set role anon; select ok(erro('select odo_rede_vagas()') like '%permission denied%','sem login não chama');
reset role; insert into odo_perfis(user_id,nome) values('00000000-0000-0000-0000-000000000005','Nova'); select ok((select not aberto from odo_perfis where nome='Nova'),'conta nova começa invisível'); select ok((select aberto from odo_perfis where nome='Dona Teste'),'quem já tinha conta não muda');
\echo TUDO PASSOU
