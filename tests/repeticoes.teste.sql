-- Teste da 131 num Postgres LOCAL e vazio (nunca no banco real): createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/repeticoes.teste.sql
\set ON_ERROR_STOP 1
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth;create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.eu', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000' || n)::uuid $$;
create function public.odo_conta() returns uuid language sql stable as $$ select auth.uid() $$;
create table public.odo_empresas(id uuid, user_id uuid, nome text);insert into public.odo_empresas values (u(1), u(1), 'Lab');
create table public.odo_clientes(id uuid, user_id uuid, reg int, nome text);insert into public.odo_clientes values (u(5), u(1), 7, 'Clínica');
create table public.odo_lab_vinculos(id uuid, cliente_id uuid);insert into public.odo_lab_vinculos values (u(6), u(5));
create table public.odo_ped_env(id uuid, user_id uuid, vinculo_id uuid, lab_id uuid, dentista_nome text, paciente text, itens jsonb, cor text, prazo date, urgente boolean, obs text, texto_ana text, status text, motivo text, respondido_em timestamptz, lab_pedidos uuid[]);
create table public.odo_pedidos(id uuid primary key default gen_random_uuid(), user_id uuid, numero int, cliente_id uuid, cliente_reg int, cliente_nome text, paciente text, tipo text, trabalho text, descricao text, dentes smallint[], qtd smallint, cor text, material text, sobre_implante boolean, prazo date, urgente boolean, status text, origem text, obs text, envio_id uuid, valor numeric);
alter table public.odo_pedidos enable row level security;
create policy d on public.odo_pedidos using (user_id = public.odo_conta()) with check (user_id = public.odo_conta());grant select, insert, update on public.odo_pedidos to authenticated;
insert into public.odo_pedidos(id, user_id, numero, trabalho, status, valor) values (u(9), u(1), 10, 'Coroa', 'producao', 100);
\i supabase/migrations/131_odonto_repeticoes.sql
\i supabase/migrations/131_odonto_repeticoes.sql
create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
select ok((select repeticao is null and valor = 100 from odo_pedidos where id = u(9)), 'pedido antigo: não conferido, valor igual');
insert into public.odo_ped_env(id, user_id, vinculo_id, lab_id, paciente, itens, status, urgente, obs) values
 (u(7), u(3), u(6), u(1), 'Maria', '[{"trabalho":"Coroa","dentes":[11],"qtd":1,"ajuste":true},{"trabalho":"Faceta","dentes":[21,22]}]', 'enviado', false, 'oi'), (u(8), u(3), u(6), u(1), 'José', '[]', 'enviado', false, null);
set role authenticated;
select set_config('t.eu', u(3)::text, false);select ok(erro($$select odo_ped_env_responde(u(7), true)$$) = 'Sem permissão', 'só o laboratório aceita');
select set_config('t.eu', u(1)::text, false);select ok(odo_ped_env_responde(u(7), true) = 2, 'laboratório aceita os 2 itens');
select ok((select repeticao and repeticao_em is not null and repeticao_motivo is null and dentes = '{11}' and numero = 11 and cliente_nome = 'Clínica' and descricao like '%Obs.: oi' from odo_pedidos where trabalho = 'Coroa' and numero > 10), 'item de ajuste nasce marcado, sem motivo');
select ok((select repeticao is null and dentes = '{21,22}' and qtd = 2 from odo_pedidos where trabalho = 'Faceta'), 'item comum nasce sem marca');
select ok(odo_ped_env_responde(u(8), true) = 1, 'pedido sem itens continua funcionando');
update odo_pedidos set repeticao = true, repeticao_motivo = 'cor', repeticao_obs = 'escura' where id = u(9);select ok((select repeticao_motivo = 'cor' from odo_pedidos where id = u(9)), 'laboratório grava o motivo');
select ok(erro($$update odo_pedidos set repeticao_motivo = 'xyz' where id = u(9)$$) like '%repeticao_check%', 'motivo desconhecido é recusado');
select ok(erro($$update odo_pedidos set repeticao = false where id = u(9)$$) like '%repeticao_check%', 'não é repetição: não pode ficar motivo pendurado');
select set_config('t.eu', u(4)::text, false);update odo_pedidos set repeticao = null, repeticao_motivo = null, repeticao_obs = null;reset role;select ok((select repeticao_motivo = 'cor' from odo_pedidos where id = u(9)), 'outra conta não muda nada');
set role anon;select ok(erro($$select odo_ped_env_responde(u(8), true)$$) like 'permission denied%', 'visitante não chama');reset role;
\echo 'TUDO CERTO'
