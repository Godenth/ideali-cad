-- Teste da 132 num Postgres LOCAL e vazio (nunca no banco real): createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/certificado.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.eu', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000' || n)::uuid $$;
insert into auth.users select u(g) from generate_series(1, 5) g;
create table public.odo_membros(user_id uuid, dono_id uuid, ativo boolean);insert into public.odo_membros values (u(2), u(1), true);
create function public.odo_conta() returns uuid language sql stable security definer as $$ select coalesce((select m.dono_id from public.odo_membros m where m.user_id = auth.uid() and m.ativo limit 1), auth.uid()) $$;
create table public.odo_empresas(id uuid, user_id uuid, nome text);insert into public.odo_empresas values (u(1), u(1), 'Lab Exemplo'), (u(4), u(4), 'Outro Lab');
create table public.odo_clientes(id uuid, user_id uuid, nome text);insert into public.odo_clientes values (u(5), u(1), 'Clínica Exemplo');
create table public.odo_pedidos(id uuid primary key, user_id uuid, numero int, cliente_id uuid, cliente_nome text, paciente text, trabalho text, material text, dentes smallint[], cor text, valor numeric, obs text, status text, apagado boolean default false);
insert into public.odo_pedidos values (u(1), u(1), 77, u(5), null, 'Dra. MARIA de Souza Lima', 'Coroa', 'Zircônia', '{46}', 'A2', 999, 'segredo', 'entregue'), (u(2), u(1), 78, null, 'Balcão', 'J.S.', '', null, null, null, 50, null, 'finalizado'), (u(3), u(1), 79, u(5), null, 'Ana', 'Coroa', null, null, null, 1, null, 'producao'), (u(4), u(4), 1, null, null, 'Beto', 'Coroa', null, null, null, 1, null, 'entregue');
\i supabase/migrations/132_odonto_certificado.sql
\i supabase/migrations/132_odonto_certificado.sql
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
create function public.sou(n int) returns void language sql as $$ select set_config('t.eu', case when n = 0 then '' else u(n)::text end, false) $$;
create table public.cod(k int, c text);grant all on public.cod to anon, authenticated;
select ok(odo_primeiro_nome('  joão  da silva') = 'João' and odo_primeiro_nome('Sr Carlos Dias') = 'Carlos' and odo_primeiro_nome('J.S.') = 'J.S.' and odo_primeiro_nome('Drica Melo') = 'Drica' and odo_primeiro_nome(null) = '', 'primeiro nome sem título e sem sobrenome');
set role authenticated;
select sou(4);select ok(erro($$select odo_cert_emite(u(1))$$) = 'sem_acesso', 'outro laboratório não emite');
select sou(0);select ok(erro($$select odo_cert_emite(u(1))$$) = 'sem_acesso', 'sem login não emite');
select sou(1);select ok(erro($$select odo_cert_emite(u(3))$$) = 'nao_pronto', 'pedido em produção não tem certificado');
insert into cod select 1, odo_cert_emite(u(1), '{"lote":"ZR-1","garantia":"  "}')->>'codigo';select ok((select length(c) = 32 from cod where k = 1), 'laboratório emite, com código de 32 letras');
select sou(2);select ok(odo_cert_emite(u(1), '{"garantia":"1 ano","material":"E.max","clinica":false}')->>'codigo' = (select c from cod where k = 1), 'equipe corrige os dados e o QR continua o mesmo');
select sou(1);insert into cod select 2, odo_cert_emite(u(2))->>'codigo';select ok(erro($$insert into odo_certificados(user_id,pedido_id,codigo,trabalho) values (u(1),u(3),repeat('a',32),'x')$$) like 'permission denied%', 'ninguém grava direto na tabela');
select sou(4);select ok((select count(*) = 0 from odo_certificados) and not odo_cert_cancela(u(1)), 'outro laboratório não vê nem cancela');
select sou(0);set role anon;
select ok((select j->>'nome' = 'Maria' and j->>'material' = 'E.max' and j->>'garantia' = '1 ano' and j->>'laboratorio' = 'Lab Exemplo' and j->'clinica' = 'null'::jsonb from (select odo_cert_ver(c) j from cod where k = 1) x), 'QR abre sem login, com primeiro nome');
select ok((select odo_cert_ver(c)::text !~ 'Souza|Lima|999|segredo|77|0000' from cod where k = 1), 'não vaza sobrenome, valor, observação, número nem código interno');
select ok((select j->>'trabalho' = 'Prótese dentária' and j->>'clinica' = 'Balcão' and j->'garantia' = 'null'::jsonb from (select odo_cert_ver(c) j from cod where k = 2) x), 'pedido incompleto também funciona, sem garantia');
select ok(odo_cert_ver(repeat('a', 32)) is null and odo_cert_ver('%') is null and odo_cert_ver(null) is null and odo_cert_ver(''' or 1=1') is null, 'código errado não devolve nada');
select ok(erro('select * from odo_certificados') like 'permission denied%' and erro($$select odo_cert_emite(u(1))$$) like 'permission denied%' and erro($$select odo_cert_cancela(u(1))$$) like 'permission denied%', 'visitante só lê pelo código');
reset role;set role authenticated;select sou(1);select ok(odo_cert_cancela(u(1)), 'laboratório cancela');
select ok((select odo_cert_ver(c) is null from cod where k = 1), 'cancelado: o QR para de abrir');select ok((select odo_cert_emite(u(1))->>'codigo' <> c from cod where k = 1), 'emitir de novo depois de cancelar gera outro código');
reset role;update odo_pedidos set apagado = true where id = u(2);select ok((select odo_cert_ver(c) is null from cod where k = 2), 'pedido excluído: o QR para de abrir');
\echo 'TUDO CERTO'
