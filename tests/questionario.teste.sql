-- Teste da 118 (questionário da vaga) num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/questionario.teste.sql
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
create function public.odo_robo(p uuid) returns boolean language sql stable as $$ select false $$; create function public.odo_par(p uuid) returns boolean language sql stable as $$ select true $$; create function public.odo_emp_selo(p uuid) returns boolean language sql stable as $$ select true $$;
\i supabase/migrations/112_odonto_rede_contatos.sql
create function public.odo_robos_anda(p_n int) returns int language plpgsql as $$ declare x record; begin for x in select 'VG' vg loop perform public.odo_rede_pede('vaga', x.vg); end loop; return 1; end $$;
\i supabase/migrations/118_odonto_questionario_vaga.sql
\i supabase/migrations/118_odonto_questionario_vaga.sql
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000'||n)::uuid $$;
create function public.sou(n int, anon boolean default false) returns void language sql as $$ select set_config('t.jwt', case when n=0 then '' else json_build_object('sub',u(n),'is_anonymous',anon)::text end, false) $$;
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
-- 2 vagas de mesmo cargo: a primeira com questionário (3 certas, 1 escrita, 2 inválidas, 1 proibida), a segunda sem
update public.odo_empresas set dados=$j${"vagas":[{"id":"nv_1","cargo":"Ceramista","area":"Protético","det":"CLT","q":[
 {"t":"u","p":"Já trabalhou com cerâmica?","o":["Sim","Não"],"c":[0],"w":3,"ob":true},{"t":"u","p":"Anos de bancada?","o":["Menos de 1","1 a 3","3 a 5","Mais de 5"],"c":[2,3],"w":2},
 {"t":"m","p":"Quais materiais?","o":["Dissilicato","Zircônia","Metal"],"c":[0,1],"w":2},{"t":"x","p":"Conte um caso difícil.","ob":true},
 {"t":"u","p":"Sem resposta certa","o":["A","B"],"c":[]},{"t":"u","p":"Qual a sua idade?","o":["A","B"],"c":[0]},"lixo"]},{"id":"nv_2","cargo":"Ceramista","area":"Protético","det":"PJ"}]}$j$ where user_id=u(1);
select 'VG'||md5(id::text||':nv_1') v1, 'VG'||md5(id::text||':nv_2') v2 from odo_empresas where user_id=u(1) \gset
select ok(position('odo_robo_candidata' in pg_get_functiondef('odo_robos_anda(int)'::regprocedure))>0,'robôs passam a responder');
select ok(not odo_quest_barra('Quantos anos de experiência? Tomada de cor, qualidade e prioridade') and odo_quest_barra('Você tem filhos?') and odo_quest_barra('Está grávida?') and odo_quest_barra('Qual sua IDADE?'),'barra só o que discrimina');
set role authenticated; select sou(2);
select ok(jsonb_array_length(odo_rede_questoes(:'v1')->'q')=4,'só as perguntas completas e permitidas'); select ok(odo_rede_questoes(:'v1')::text !~ '"(c|w|ob)"','resposta esperada e peso não vão para o candidato');
select ok(odo_rede_questoes(:'v2') is null and odo_rede_questoes('VGnada') is null,'vaga sem questionário');
select odo_rede_questoes(:'v1')->>'v' as v \gset
select ok(erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1','velha','[[0],[2],[0,1],"ok"]'))='REDE_MUDOU','questionário mudou no meio: avisa');
select ok(erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0],[2],[0,1]]'))='REDE_RESPONDA' and erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0,1],[2],[0],"a"]'))='REDE_RESPONDA' and erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0],[9],[0],"a"]'))='REDE_RESPONDA' and erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0],[2],[0],"  "]'))='REDE_RESPONDA','resposta faltando ou errada não passa');
select ok(erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0],[2],[0],"meu zap 11 90000-1111"]'))='REDE_CONTATO','telefone na resposta é barrado');
select ok(jsonb_array_length(odo_rede_meus_contatos())=0,'erro não deixa candidatura pela metade');
select ok(odo_rede_candidata(:'v1',:'v','[[0],[3],[0,2],"Refiz a cor com foto."]') is not null,'envia'); select ok(erro(format('select odo_rede_candidata(%L,%L,%L)',:'v1',:'v','[[0],[2],[0,1],"a"]'))='REDE_JA_ENVIADO','não responde duas vezes');
select ok(odo_rede_meus_contatos()->0->'quest'='null' and odo_rede_meus_contatos()::text !~ '"pct"','candidato não vê a nota nem o gabarito');
select sou(4); select ok(odo_rede_candidata(:'v1',:'v','[[1],[2],[],"Outro caso."]') is not null and odo_rede_candidata(:'v2',null,null) is not null,'outra pessoa, e vaga sem questionário');
select sou(1); create temp table c as select x from jsonb_array_elements(odo_rede_meus_contatos()) x;
select ok((select x->'quest'->>'pct'='86' and x->'quest'->>'falta'='false' and x->>'vid'='nv_1' from c where x->'quest'->'q'->0->'r'='[0]'),'3+2+1 de 7 = 86%');
select ok((select x->'quest'->>'pct'='29' and x->'quest'->>'falta'='true' from c where x->'quest'->'q'->0->'r'='[1]'),'2 de 7 = 29%, falta o obrigatório');
select ok((select x->'quest'='null' and x->>'vid'='nv_2' from c where x->>'vid'='nv_2'),'mesmo cargo: cada candidato fica na vaga certa');
select ok(odo_rede_questoes(:'v1') is null,'a própria empresa não responde'); reset role;
update odo_empresas set dados=jsonb_set(dados,'{vagas,0,q}','[]') where user_id=u(1); set role authenticated; select ok((select count(*)=2 from jsonb_array_elements(odo_rede_meus_contatos()) x where x->'quest'->>'pct' is not null),'mudar depois não apaga quem já respondeu');
select sou(3); select ok(jsonb_array_length(odo_rede_meus_contatos())=0,'funcionário não vê respostas');
select sou(6,true); select ok(odo_rede_questoes(:'v1') is null,'conta provisória não vê'); select ok(erro($$select odo_quest_da('x')$$) like '%permission denied%' and erro($$select odo_robo_candidata('x')$$) like '%permission denied%','funções internas fechadas');
set role anon; select ok(erro($$select odo_rede_questoes('x')$$) like '%permission denied%','sem login não chama');
reset role; update odo_empresas set dados=$j${"vagas":[{"id":"nv_1","cargo":"Ceramista","q":[{"t":"u","p":"A?","o":["Sim","Não"],"c":[0]},{"t":"m","p":"B?","o":["1","2","3"],"c":[0,1]},{"t":"x","p":"C?"}]}]}$j$ where user_id=u(1); delete from odo_rede_contatos;
select sou(2); select odo_robo_candidata(:'v1'); select ok((select (quest->>'pct')::int between 0 and 100 from odo_rede_contatos),'robô responde certo pelo mesmo caminho');
\echo TUDO PASSOU
