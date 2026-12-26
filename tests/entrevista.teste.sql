-- Teste da 121 (entrevista por vídeo) num Postgres LOCAL e vazio (nunca no banco real):  createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/entrevista.teste.sql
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
create schema realtime; create table realtime.messages(id serial, topic text, extension text, payload jsonb); alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic',true),'') $$; grant usage on schema realtime to authenticated; grant select, insert on realtime.messages to authenticated; grant usage on all sequences in schema realtime to authenticated;
\i supabase/migrations/121_odonto_entrevista.sql
\i supabase/migrations/121_odonto_entrevista.sql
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
create function public.eid(n int) returns uuid language sql stable security definer as $$ select id from public.odo_rede_entrevistas where contato_id=k(n) $$;
create function public.h(m int) returns timestamptz language sql stable as $$ select date_trunc('minute',now()) + make_interval(mins=>m) $$;
create function public.conv(n int, hs timestamptz[], rec text default '') returns text language sql as $$ select erro(format('select odo_entr_convida(%L,%L,30,%L)',k(n),hs,rec)) $$;
create function public.canal(i uuid) returns boolean language sql as $$ select set_config('realtime.topic','entr:'||i,false); select odo_entr_canal('entr:'||i) $$;
create function public.fala() returns text language sql as $$ select erro('insert into realtime.messages(topic,extension) values(realtime.topic(),''broadcast'')') $$;
set role authenticated; select sou(1);
select ok(conv(2,array[]::timestamptz[])='ENTR_DADOS' and conv(2,array[h(60),h(120),h(180),h(240)])='ENTR_DADOS' and conv(2,array[h(-60)])='ENTR_DADOS' and conv(2,array[h(60000)])='ENTR_DADOS','horário vazio, demais, passado ou longe não passa');
select ok(conv(2,array[h(60)],'liga 11 90000-1111')='REDE_CONTATO' and conv(5,array[h(60)])='ENTR_ROBO','recado com telefone e perfil de teste não passam');
select sou(4); select ok(conv(2,array[h(60)])='ENTR_NAO_ACHEI','outra conta não convida candidato alheio'); select sou(3); select ok(conv(2,array[h(60)])='ENTR_NAO_ACHEI','funcionário também não'); select sou(1,true); select ok(conv(2,array[h(60)])='REDE_ENTRAR','conta provisória não convida');
select sou(1); select ok(conv(2,array[h(8),h(120)],'Vamos conversar.')='passou' and conv(4,array[h(20),h(120)])='passou','convida os dois');
select ok(erro('select * from odo_rede_entrevistas') like '%permission denied%','tabela fechada'); select ok(erro(format('select odo_entr_escolhe(%L,%L)',eid(2),h(8)))='ENTR_NAO_ACHEI','a empresa não escolhe pelo candidato'); select ok(not canal(eid(2)),'sala fechada antes de marcar');
select sou(2); select ok(jsonb_array_length(odo_rede_meus_contatos()->0->'entr'->'horarios')=2 and not (odo_rede_meus_contatos()->0->'entr') ? 'anotou','candidato vê os horários e o recado');
select ok(erro(format('select odo_entr_escolhe(%L,%L)',eid(2),h(99)))='ENTR_MUDOU','só vale horário oferecido'); select odo_entr_escolhe(eid(2),h(8)); select ok((odo_rede_meus_contatos()->0->'entr'->>'aberta')::boolean,'marcou: a sala abre 10 minutos antes');
select sou(4); select ok(erro(format('select odo_entr_escolhe(%L,%L)',eid(4),h(20)))='ENTR_OCUPADO' and jsonb_array_length((select x->'entr'->'horarios' from jsonb_array_elements(odo_rede_meus_contatos()) x where x->>'id'=k(4)::text))=1,'horário que bate com outra entrevista some'); select ok(not canal(eid(2)) and fala() like '%row-level%' and erro(format('select odo_entr_abre(%L)',eid(2)))='ENTR_NAO_ACHEI','estranho não entra na sala'); select odo_entr_escolhe(eid(4),h(120)); select ok(not canal(eid(4)),'sala fechada longe do horário');
select ok(erro(format('select odo_entr_abre(%L)',eid(4)))='ENTR_FECHADA','candidato não abre antes da hora');
select sou(2); select ok(canal(eid(2)) and fala()='passou','candidato entra no canal'); select ok((select count(*) from realtime.messages)=1,'e ouve'); select ok(not odo_entr_abre(eid(2)) ? 'anota','candidato não recebe anotações');
select ok(erro(format('select odo_entr_pergunta(%L,%L,60)',eid(2),'Oi?'))='ENTR_NAO_ACHEI' and erro(format('select odo_entr_anota(%L,%L)',eid(2),'x'))='ENTR_NAO_ACHEI' and erro(format('select odo_entr_encerra(%L)',eid(2)))='ENTR_NAO_ACHEI','candidato não manda pergunta, nem anota, nem encerra');
select sou(1); select ok(canal(eid(2)) and fala()='passou','empresa entra no canal'); select set_config('realtime.topic','outro',false); select ok(fala() like '%row-level%','outro canal continua fechado');
select ok((select not (x->'entr'->>'visto')::boolean from jsonb_array_elements(odo_rede_meus_contatos()) x where x->>'id'=k(2)::text),'empresa é avisada da resposta'); select odo_entr_visto(array[eid(2)]); select ok((select (x->'entr'->>'visto')::boolean from jsonb_array_elements(odo_rede_meus_contatos()) x where x->>'id'=k(2)::text),'aviso some depois de visto');
select ok(odo_entr_inicia(eid(2))=0,'começa a contar'); select odo_entr_anota(eid(2),'Boa comunicação.');
select ok(erro(format('select odo_entr_pergunta(%L,%L,60)',eid(2),'Você tem filhos?'))='ENTR_PERGUNTA' and erro(format('select odo_entr_pergunta(%L,%L,61)',eid(2),'Cor?'))='ENTR_PERGUNTA','pergunta proibida ou tempo errado não passam');
select ok(odo_entr_pergunta(eid(2),'Como corrige a cor?',120)=0,'manda a pergunta'); select ok(erro(format('select odo_entr_pergunta(%L,%L,60)',eid(2),'Outra?'))='ENTR_ABERTA','uma de cada vez'); select ok(odo_entr_tempo(eid(2),0,false)=180,'mais 1 minuto');
select sou(2); select ok((odo_entr_abre(eid(2))->'prova'->0->>'falta_s')::int between 175 and 180,'relógio do servidor'); select odo_entr_responde(eid(2),0,'Comparo com a escala.'); select ok(erro(format('select odo_entr_responde(%L,0,%L)',eid(2),'troca'))='ENTR_TEMPO' and erro(format('select odo_entr_responde(%L,-1,%L)',eid(2),'x'))='ENTR_TEMPO','resposta enviada não muda');
select sou(1); select odo_entr_nota(eid(2),0,1); select ok(erro(format('select odo_entr_nota(%L,0,0.3)',eid(2)))='ENTR_DADOS','nota só fraco, médio ou bom'); select odo_entr_pergunta(eid(2),'Segunda?',60); reset role; update odo_rede_entrevistas set prova=jsonb_set(prova,'{1,ini}',to_jsonb(now()-interval '20 seconds')) where contato_id=k(2); set role authenticated; select ok(odo_entr_tempo(eid(2),1,true)=0,'parar agora');
select sou(2); select odo_entr_responde(eid(2),1,'Meia resp'); select ok(odo_entr_abre(eid(2))->'prova'->1->>'r'='Meia resp' and odo_entr_abre(eid(2))::text !~ 'nota','quem parou ainda entrega o que escreveu, sem ver a nota');
select sou(1); select ok(odo_entr_abre(eid(2))->>'anota'='Boa comunicação.' and odo_entr_abre(eid(2))->'prova'->0->>'nota'='1','empresa vê nota e anotação'); select odo_entr_encerra(eid(2)); select ok(conv(2,array[h(500)])='ENTR_FEITA' and not canal(eid(2)),'encerrada: a sala fecha'); select odo_entr_nota(eid(2),1,0.5);
select sou(2); select ok(erro(format('select odo_entr_abre(%L)',eid(2)))='ENTR_FECHADA','candidato não volta depois do fim');
select sou(4); select ok(odo_entr_nao(eid(4),true),'pede outro horário'); select sou(1); select ok(conv(4,array[h(6)])='passou' ,'convida de novo'); select sou(4); select odo_entr_escolhe(eid(4),h(6)); select ok(canal(eid(4)),'marcou de novo');
reset role; update odo_rede_contatos set status='recusado' where id=k(4); set role authenticated; select ok(not canal(eid(4)),'candidatura recusada fecha a sala'); reset role;
select ok(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'odo_entr%' and (has_function_privilege('anon',p.oid,'execute') or (not has_function_privilege('authenticated',p.oid,'execute')) <> (p.proname in ('odo_entr_viva','odo_entr_aberta','odo_entr_choca','odo_entr_resumo','odo_entr_dona')))),'permissões certas');
select 'TUDO PASSOU' as fim;
