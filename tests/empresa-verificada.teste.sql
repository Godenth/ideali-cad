-- Teste da 113 num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/empresa-verificada.teste.sql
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
alter table public.odo_empresas add criado_em timestamptz default now();
create table public.admins(user_id uuid); insert into public.admins values ('00000000-0000-0000-0000-000000000005');
create table public.admin_log(id bigserial primary key, admin_id uuid not null, alvo_id uuid not null, acao text not null, antes jsonb, depois jsonb, criado_em timestamptz default now());
create function public.admin_seguro() returns boolean language sql stable security definer set search_path to '' as $$ select exists(select 1 from public.admins where user_id = auth.uid()) $$;
insert into public.odo_empresas(user_id,tipo,nome,uf,cidade) values ('00000000-0000-0000-0000-000000000004','dental','Loja Teste','SP','Santos');
\i supabase/migrations/112_odonto_rede_contatos.sql
\i supabase/migrations/113_odonto_empresa_verificada.sql
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub','00000000-0000-0000-0000-00000000000'||n,'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;

select id e1 from odo_empresas where nome='Clinica Sigilosa' \gset
select 'P'||lpad((abs(hashtext('00000000-0000-0000-0000-000000000002')) % 10000)::text,4,'0') p2 \gset
select ok(odo_cnpj_ok('11222333000181') and odo_cnpj_ok('12ABC34501DE35'),'CNPJ antigo e CNPJ novo com letras são aceitos');
select ok(not odo_cnpj_ok('11222333000182') and not odo_cnpj_ok('11111111111111') and not odo_cnpj_ok('12ABC34501DE36') and not odo_cnpj_ok(null),'CNPJ errado não passa');
create function public.ver(e uuid) returns text language sql security definer as $$ select coalesce((select mudou_em::text from odo_empresas_verif where empresa_id=e),'')||'|'||nome from odo_empresas where id=e $$;
set role authenticated;
select sou(1);
select ok(erro('select * from odo_empresas_verif') like '%permission denied%' and erro($$update odo_empresas_verif set status='aprovada'$$) like '%permission denied%','tabela fechada: empresa não lê nem se aprova');
select ok(odo_verif_minha()->>'status'='sem','começa sem selo');
select ok(erro(format('select odo_rede_pede(%L,%L)','prof',:'p2'))='REDE_SEM_SELO','sem selo não chama profissional');
select ok(erro($$select odo_verif_pede('cnpj','11222333000182','Razao Teste','Dona Teste','123','RJ')$$)='VERIF_CNPJ' and erro($$select odo_verif_pede('cnpj','11.222.333/0001-81','','Dona Teste','123','RJ')$$)='VERIF_RAZAO' and erro($$select odo_verif_pede('cnpj','11.222.333/0001-81','Razao Teste','Dona Teste','','RJ')$$)='VERIF_CRO' and erro($$select odo_verif_pede('cro','','','Dona Teste','123','XX')$$)='VERIF_CRO' and erro($$select odo_verif_pede(null,'','','Dona Teste','123','RJ')$$)='VERIF_FORMA','campos errados são recusados pelo servidor');
select ok(odo_verif_pede('cnpj','11.222.333/0001-81','Razao Teste','Dona Teste','CRO 1234','rj'),'pede o selo'); select ok(odo_verif_minha()->>'status'='aguardando' and odo_verif_minha()->>'cnpj'='11222333000181','fica aguardando');
select ok(erro('select odo_verif_fila()') like '%restrito%' and erro(format('select odo_verif_decide(%L,%L,%L,%L)',:'e1','aprovar','x',ver(:'e1'))) like '%restrito%','usuário comum não abre a fila nem aprova');
select sou(3); select ok(odo_verif_minha()::text='{"status": "sem"}','funcionário não vê CNPJ nem CRO'); select ok(erro($$select odo_verif_pede('cro','','','Func Teste','1','RJ')$$)='VERIF_SEM_EMPRESA','funcionário não pede pela empresa');
select sou(2); select ok(erro('select odo_verif_fila()') like '%restrito%' and odo_verif_minha() is null,'quem não tem empresa não vê nada');
select sou(4); select ok(odo_verif_pede('cnpj','12ABC34501DE35','Loja Teste Ltda','Curioso Teste','',''),'comércio com CNPJ não precisa de CRO'); select ok(odo_verif_pede('cro','','','Curioso Teste','1234','RJ'),'autônomo pede só com CRO');
select sou(5); select ok(jsonb_array_length(odo_verif_fila())=2 and (select x->>'igual_cro' from jsonb_array_elements(odo_verif_fila()) x where x->>'nome'='Loja Teste')='Clinica Sigilosa','master vê a fila e o aviso de CRO repetido');
select ver(:'e1') v1 \gset
select ok(erro(format('select odo_verif_decide(%L,%L,%L,%L)',:'e1','falta','',:'v1'))='VERIF_MOTIVO','pedir informação exige o motivo');
select ok(odo_verif_decide(:'e1','falta','Falta conferir o CRO',:'v1'),'master pede informação');
select ok(erro(format('select odo_verif_decide(%L,%L,%L,%L)',:'e1','aprovar','',:'v1'))='VERIF_MUDOU','decisão com dados velhos não passa');
select sou(1); select ok(odo_verif_minha()->>'motivo'='Falta conferir o CRO' and (odo_verif_minha()->>'novo')::boolean,'empresa recebe o motivo e o aviso'); select odo_verif_visto(); select ok(not (odo_verif_minha()->>'novo')::boolean,'aviso some depois de visto');
select ok(odo_verif_pede('cnpj','11222333000181','Razao Teste','Dona Teste','1234','RJ'),'corrige e envia de novo');
select sou(5); select ver(:'e1') v2 \gset
reset role; update odo_empresas set nome='Trocado' where id=:'e1'; set role authenticated; select sou(5); select ok(erro(format('select odo_verif_decide(%L,%L,%L,%L)',:'e1','aprovar','',:'v2'))='VERIF_MUDOU','trocou o nome com a fila aberta: não aprova'); reset role; update odo_empresas set nome='Clinica Sigilosa' where id=:'e1'; set role authenticated; select sou(5);
select ok(odo_verif_decide(:'e1','aprovar','',:'v2'),'master aprova');
select sou(2); select ok(jsonb_array_length(odo_rede_selos()->'emp')=1 and jsonb_array_length(odo_rede_selos()->'vagas')=2 and odo_rede_selos()::text !~ 'Sigilosa|11222333|1234"','a Rede recebe só o selo, sem nome nem documento');
select sou(3); select ok(odo_verif_minha()::text='{"status": "aprovada"}','funcionário vê só que tem selo');
select sou(1); select ok(odo_rede_pede('prof',:'p2') is not null,'com selo chama profissional');
reset role; update odo_empresas set nome='Clinica Famosa' where id=:'e1'; set role authenticated;
select sou(1); select ok(odo_verif_minha()->>'status'='nome' and jsonb_array_length(odo_rede_selos()->'emp')=0,'mudou o nome depois de aprovada: perde o selo');
select ok(odo_verif_pede('cnpj','11222333000181','Razao Teste','Dona Teste','1234','RJ'),'pede de novo'); select ok(odo_verif_minha()->>'status'='aguardando','volta para a fila');
reset role; delete from odo_empresas_verif where empresa_id=:'e1'; set role authenticated;
select sou(5); select ok(erro(format('select odo_verif_decide(%L,%L,%L,%L)',:'e1','aprovar','',ver(:'e1')))='VERIF_MOTIVO','aprovar quem não pediu exige dizer como conferiu'); select ok(odo_verif_decide(:'e1','aprovar','Conheço o dono',ver(:'e1')),'master aprova sem pedido, com motivo');
select sou(1); select ok(odo_verif_minha()->>'status'='aprovada' and odo_verif_minha()->>'motivo' is null,'o motivo interno não aparece para a empresa');
select sou(6,true); select ok(odo_rede_selos() is null and odo_verif_minha() is null and erro($$select odo_verif_pede('cro','','','Teste','1','RJ')$$)='VERIF_ENTRAR','conta provisória não usa');
set role anon; select ok(erro('select odo_rede_selos()') like '%permission denied%' and erro('select odo_verif_fila()') like '%permission denied%','sem login não chama');
reset role; select ok((select count(*) from admin_log)=3 and (select bool_and(depois::text !~ '11222333') from admin_log),'decisões ficam registradas, sem CNPJ no registro');
\echo TUDO PASSOU
