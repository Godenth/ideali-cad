-- Teste da 119 (teste com prazo) num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/teste-candidato.teste.sql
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
create table public.odo_robos(user_id uuid); create function public.odo_robo(p uuid) returns boolean language sql stable security definer as $$ select exists(select 1 from public.odo_robos r where r.user_id=p) $$; create function public.odo_par(p uuid) returns boolean language sql stable as $$ select true $$; create function public.odo_emp_selo(p uuid) returns boolean language sql stable as $$ select true $$;
create function public.odo_robo_um(a text[]) returns text language sql volatile as $$ select a[1] $$; create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),nullif(current_setting('t.jwt',true),''),'{}')::jsonb $$;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); create table storage.objects(bucket_id text, name text, primary key(bucket_id,name)); alter table storage.objects enable row level security; grant usage on schema storage to authenticated, anon; grant select, insert, delete on storage.objects to authenticated, anon;
\i supabase/migrations/112_odonto_rede_contatos.sql
create function public.odo_robos_anda(p_n int) returns int language plpgsql as $$ declare h int := 12; x record; begin
  if h between 1 and 5 then p_n := greatest(1, p_n / 5); end if;
  for x in select 'VG' vg limit 0 loop perform public.odo_rede_pede('vaga', x.vg); end loop; return 1; end $$;
\i supabase/migrations/118_odonto_questionario_vaga.sql
\i supabase/migrations/119_odonto_teste_candidato.sql
\i supabase/migrations/119_odonto_teste_candidato.sql
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000'||n)::uuid $$;
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub',u(n),'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
create function public.sobe(d text, arq text) returns text language sql as $$ select erro(format('insert into storage.objects values(%L,%L)','odonto-teste',d||arq)) $$;
-- 2 e 4 candidatos, 5 robô
insert into public.odo_perfis(user_id,nome,prof) values(u(5),'Robo','Protético'); insert into public.odo_robos values(u(5));
insert into public.odo_rede_contatos(id,tipo,de_user,para_user,para_empresa,vaga_id,vaga_cargo) select ('10000000-0000-0000-0000-00000000000'||n)::uuid,'vaga',u(n),u(1),(select id from odo_empresas where user_id=u(1)),'VGx','Ceramista' from unnest(array[2,4,5]) n;
create function public.k(n int) returns uuid language sql immutable as $$ select ('10000000-0000-0000-0000-00000000000'||n)::uuid $$; create function public.tid(n int) returns uuid language sql stable security definer as $$ select id from public.odo_rede_testes where contato_id=k(n) $$;
create function public.q0() returns jsonb language sql immutable as $$ select '[{"t":"u","p":"Primeiro passo?","o":["Foto","Glaze"],"c":[0],"pt":2},{"t":"u","p":"Material?","o":["A","B","C"],"c":[1],"pt":2},{"t":"x","p":"Explique.","pt":3},{"t":"f","p":"Mande foto.","pt":3}]'::jsonb $$;
set role authenticated; select sou(1);
select ok(erro($$select odo_teste_envia(array[k(2)],'[]','',2,null)$$)='TESTE_PERGUNTAS' and erro($$select odo_teste_envia(array[k(2)],q0()||'[{"t":"x","p":"Tem filhos?"}]','',2,null)$$)='TESTE_PERGUNTAS','teste vazio ou com pergunta proibida não sai');
select ok(erro($$select odo_teste_envia(array[k(2)],q0(),'liga 11 90000-1111',2,null)$$)='REDE_CONTATO' and erro($$select odo_teste_envia(array[k(2)],q0(),'',3,null)$$)='TESTE_DADOS','recado com telefone e prazo errado não passam');
select sou(4); select ok(odo_teste_envia(array[k(2)],q0(),'',2,null)=0,'outra conta não manda teste para candidato alheio'); select sou(3); select ok(odo_teste_envia(array[k(2)],q0(),'',2,null)=0,'funcionário também não');
select sou(1); select ok(odo_teste_envia(array[k(2),k(4),k(5)],q0(),'Faça com calma.',2,null)=3,'envia para os 3 escolhidos'); select ok(odo_teste_envia(array[k(2)],q0(),'',2,null)=0,'não manda duas vezes');
reset role; select ok((select prazo at time zone 'America/Sao_Paulo' = ((now() at time zone 'America/Sao_Paulo')::date+2)::timestamp + interval '18 hours' from odo_rede_testes where contato_id=k(2)),'prazo: 18h de Brasília, dois dias depois'); set role authenticated;
select ok(odo_teste_abre(tid(2)) ? 'q' and not odo_teste_abre(tid(2)) ? 'resp','empresa ainda não vê respostas'); select ok(erro('select * from odo_rede_testes') like '%permission denied%','tabela fechada');
select sou(2); select ok(odo_teste_abre(tid(2))='{"n": 4}','candidato não vê as perguntas antes de começar'); select ok((odo_rede_meus_contatos()->0->'teste'->>'recado')='Faça com calma.' and odo_rede_meus_contatos()::text !~ 'Primeiro passo|"pct"','lista mostra o recado, sem perguntas nem nota');
select ok(erro(format('select odo_teste_responde(%L,0,%L)',tid(2),'[0]'))='TESTE_ACABOU','não responde sem começar'); select ok(odo_teste_comeca(tid(2))::text !~ '"c"|"pt"' and odo_teste_comeca(tid(2))::text ~ 'Primeiro passo','começou: vê as perguntas, sem a certa');
select odo_teste_responde(tid(2),0,'[0]'), odo_teste_responde(tid(2),1,'[2]'), odo_teste_responde(tid(2),2,'"Faço o enceramento antes."');
select ok(erro(format('select odo_teste_responde(%L,1,%L)',tid(2),'[7]'))='REDE_RESPONDA' and erro(format('select odo_teste_responde(%L,2,%L)',tid(2),'"zap 11 90000-1111"'))='REDE_CONTATO' and erro(format('select odo_teste_responde(%L,3,%L)',tid(2),'["outra/pasta/x.jpg"]'))='REDE_RESPONDA' and erro(format('select odo_teste_responde(%L,9,%L)',tid(2),'[0]'))='REDE_RESPONDA','resposta inválida não entra');
select ok(sobe(u(2)||'/'||tid(2)||'/','a.jpg')='passou' and sobe(u(2)||'/'||tid(2)||'/','solta.jpg')='passou' and sobe(u(4)||'/'||tid(4)||'/','a.jpg') like '%row-level%' and sobe(u(2)||'/'||tid(4)||'/','a.jpg') like '%row-level%','arquivo só na pasta do próprio teste');
select odo_teste_responde(tid(2),3,jsonb_build_array(u(2)||'/'||tid(2)||'/a.jpg')); select sou(1); select ok((select count(*) from storage.objects)=0,'antes da entrega a empresa não abre o arquivo'); select ok(erro(format('select odo_teste_nota(%L,%L)',tid(2),'{"2":1}'))='TESTE_NAO_ACHEI','nem dá nota');
select sou(4); select ok(erro(format('select odo_teste_abre(%L)',tid(2)))='TESTE_NAO_ACHEI' and not odo_teste_entrega(tid(2)),'outro candidato não abre nem entrega'); select sou(2); select ok(odo_teste_entrega(tid(2)),'entrega'); select ok(erro(format('select odo_teste_responde(%L,0,%L)',tid(2),'[1]'))='TESTE_ACABOU' and sobe(u(2)||'/'||tid(2)||'/','b.jpg') like '%row-level%','depois de entregar não muda nada');
select sou(1); select ok((select count(*) from storage.objects)=1,'entregue: a empresa abre só o que foi respondido'); select ok((odo_teste_abre(tid(2))->'conta'->>'falta')='2' and odo_teste_abre(tid(2))->'conta'->'pct'='null','falta corrigir duas');
select ok(erro(format('select odo_teste_nota(%L,%L)',tid(2),'{"0":1}'))='TESTE_DADOS' and erro(format('select odo_teste_nota(%L,%L)',tid(2),'{"2":2}'))='TESTE_DADOS','nota inválida não entra'); select ok(odo_teste_nota(tid(2),'{"2":1,"3":0.5}')->>'pct'='65','2+0+3+1,5 de 10 = 65%');
select sou(2); select ok(odo_rede_meus_contatos()::text !~ '"pct"|"pts"' and odo_teste_abre(tid(2))::text !~ 'notas','candidato não vê a nota');
select sou(4); select odo_teste_comeca(tid(4)); select odo_teste_responde(tid(4),0,'[0]'); reset role; update odo_rede_testes set tempo=30, inicio=now()-interval '31 minutes' where contato_id=k(4); set role authenticated;
select ok(erro(format('select odo_teste_responde(%L,1,%L)',tid(4),'[1]'))='TESTE_ACABOU','relógio acabou no servidor'); select sou(1); select ok(odo_teste_abre(tid(4))->'conta'->>'pct'='20','acabou o tempo: a empresa vê o que ficou guardado');
select ok(odo_teste_prazo(array[tid(4),tid(2)],1)=1,'mais prazo só para quem não entregou'); select sou(4); select odo_teste_responde(tid(4),1,'[1]'); select ok(odo_teste_nao(tid(4)) and not odo_teste_nao(tid(4)),'candidato pode desistir'); select sou(2); select ok(odo_teste_prazo(array[tid(4)],1)=0,'candidato não muda prazo');
reset role; update odo_rede_testes set criado_em=now()-interval '5 minutes' where contato_id=k(5); select sou(0); select setseed(.3); select odo_robos_anda(10); select ok((select status in ('entregue','recusado') from odo_rede_testes where contato_id=k(5)),'robô faz o teste');
select ok(coalesce(current_setting('request.jwt.claims',true),'')='','robô não deixa a sessão aberta');
set role authenticated; select sou(6,true); select ok(erro($$select odo_teste_envia(array[k(2)],q0(),'',2,null)$$)='REDE_ENTRAR','conta provisória não envia'); set role anon; select ok(erro($$select odo_teste_abre(k(2))$$) like '%permission denied%','sem login não chama');
\echo TUDO PASSOU
