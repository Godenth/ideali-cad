-- Teste da 130 num Postgres LOCAL e vazio (nunca no banco real), a partir da raiz do repositório:
-- createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/prazo-laboratorio.teste.sql
\set ON_ERROR_STOP 1
\if :{?mig} \else \set mig supabase/migrations/130_odonto_prazo_resposta.sql
\endif
do $$ begin if current_database() = 'postgres' then raise exception 'use um banco local de teste'; end if; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.eu', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
create function public.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000' || n)::uuid $$;
insert into auth.users select public.u(g) from generate_series(1, 5) g;
-- 1 laboratório · 2 equipe do laboratório · 3 clínica · 4 outro laboratório · 5 equipe desligada
create table public.odo_membros(user_id uuid, dono_id uuid, ativo boolean);
insert into public.odo_membros values (public.u(2), public.u(1), true), (public.u(5), public.u(1), false);
create table public.odo_empresas(id uuid primary key, user_id uuid, nome text);
insert into public.odo_empresas values (public.u(1), public.u(1), 'Lab Exemplo'), (public.u(4), public.u(4), 'Outro Lab');
create table public.odo_clientes(id uuid primary key, user_id uuid, nome text);
insert into public.odo_clientes values (public.u(3), public.u(1), 'Clínica Exemplo');
create table public.odo_ped_env(id uuid primary key, user_id uuid, lab_id uuid, enviado_em timestamptz, prazo_inicio timestamptz);
create table public.odo_feriados(dia date primary key, nome text);
insert into public.odo_feriados values ('2026-12-25', 'Natal'), ('2027-01-01', 'Ano-Novo');
create table public.odo_pedidos(id uuid primary key default gen_random_uuid(), user_id uuid, numero int, cliente_id uuid, cliente_nome text, envio_id uuid,
  paciente text, trabalho text, material text, dentes smallint[], qtd smallint, cor text, tipo text default 'analogico', sobre_implante boolean, urgente boolean default false,
  status text default 'producao', desenho_feito boolean, enviado_inove boolean, em_maquiagem boolean, arquivado boolean default false, apagado boolean default false,
  falta_info text, aguardando_pendencia boolean default false, motivo_pendencia text, pendencia_aguardando_conferencia boolean, valor numeric, prazo date,
  prazo_inicio timestamptz, criado_em timestamptz default now(), finalizado_em timestamptz, entregue_em timestamptz, atualizado_em timestamptz);
create function public.odo_conta() returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce((select m.dono_id from public.odo_membros m where m.user_id = auth.uid() and m.ativo limit 1), auth.uid()) $$;
create function public.odo_dia_util(d date) returns boolean language sql stable as $$
  select extract(isodow from d) < 6 and not exists (select 1 from public.odo_feriados f where f.dia = d) $$;
create function public.odo_prazo_faixa(txt text) returns int[] language sql immutable as $$
  select case when lower(txt) ~ 'protocolo' then array[10, 10] when lower(txt) ~ 'metalo' then array[7, 10] else array[5, 7] end $$;
create function public.odo_prazo_dia(inicio timestamptz, n int) returns date language plpgsql stable as $$
declare loc timestamp := inicio at time zone 'America/Sao_Paulo'; d date := loc::date; k int := 1; begin
  if not (public.odo_dia_util(d) and extract(hour from loc) < 13) then loop d := d + 1; exit when public.odo_dia_util(d); end loop; end if;
  while k < n loop d := d + 1; if public.odo_dia_util(d) then k := k + 1; end if; end loop; return d; end $$;
create function public.odo_etapa(s text, t text, df boolean, ei boolean, em boolean, a boolean) returns text language sql immutable as $$
  select case when s = 'cancelado' then 'Cancelado' when s = 'entregue' then 'Entregue' when coalesce(a, false) and s in ('desenho','aguardando','producao','finalizado') then 'Entregue'
    when s = 'finalizado' then 'Pronto' when s = 'aguardando' then 'Aguardando informação' when s = 'producao' then 'Em produção' when s = 'desenho' then 'Desenho CAD' end $$;
alter table public.odo_pedidos enable row level security;
create policy d on public.odo_pedidos using (user_id = (select public.odo_conta())) with check (user_id = (select public.odo_conta()));
grant select, insert, update on public.odo_pedidos to authenticated;
grant select on public.odo_feriados, public.odo_ped_env to authenticated;

\i :mig
\i :mig
-- (rodou duas vezes de propósito)

create function public.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALHOU: %', t; end if; raise notice 'ok   %', t; end $$;
create function public.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlerrm; end $$;
create function public.sou(n int) returns void language sql as $$ select set_config('t.eu', case when n = 0 then '' else public.u(n)::text end, false) $$;
-- início de prazo que faz o pedido (7 dias úteis) vencer no dia pedido
create function public.ini_para(alvo date) returns timestamptz language plpgsql as $$ declare d date := alvo; begin
  loop if public.odo_dia_util(d) and public.odo_prazo_dia((d + time '09:00') at time zone 'America/Sao_Paulo', 7) = alvo then return (d + time '09:00') at time zone 'America/Sao_Paulo'; end if; d := d - 1; end loop; end $$;
create function public.util_mais(n int) returns date language plpgsql as $$ declare d date := (now() at time zone 'America/Sao_Paulo')::date; k int := 0; begin
  while k < abs(n) loop d := d + sign(n)::int; if public.odo_dia_util(d) then k := k + 1; end if; end loop; return d; end $$;

-- ===== relógio: véspera, dia, 18h, fim de semana e feriado =====
select ok(public.odo_prazo_logo('2026-12-29', '2026-12-28 10:00-03'), 'vence amanhã: avisa');
select ok(public.odo_prazo_logo('2026-12-28', '2026-12-28 17:59-03'), 'vence hoje, antes das 18h: avisa');
select ok(not public.odo_prazo_logo('2026-12-28', '2026-12-28 18:00-03'), 'passou das 18h do último dia: não avisa mais');
select ok(not public.odo_prazo_logo('2026-12-30', '2026-12-28 10:00-03'), 'faltam 2 dias úteis: ainda não avisa');
select ok(public.odo_prazo_logo('2026-12-21', '2026-12-18 10:00-03'), 'sexta para segunda: avisa');
select ok(public.odo_prazo_logo('2026-12-28', '2026-12-24 10:00-03'), 'véspera de Natal para segunda: avisa');
select ok(public.odo_prazo_logo('2026-12-28', '2026-12-27 10:00-03'), 'domingo para segunda: avisa');
select ok(not public.odo_prazo_logo(null), 'sem prazo: não avisa');

-- ===== pedidos =====
insert into public.odo_ped_env values (public.u(7), public.u(3), public.u(1), public.ini_para(public.util_mais(1)), null);
insert into public.odo_pedidos(id, user_id, numero, cliente_id, paciente, trabalho, prazo_inicio, prazo) values
  (public.u(1), public.u(1), 1, public.u(3), 'Lançado pelo lab', 'Coroa', public.ini_para(public.util_mais(1)), '2027-06-01'),
  (public.u(3), public.u(1), 3, public.u(3), 'Vencido', 'Coroa', public.ini_para(public.util_mais(-1)), null),
  (public.u(4), public.u(1), 4, public.u(3), 'Longe', 'Coroa', public.ini_para(public.util_mais(4)), null);
insert into public.odo_pedidos(id, user_id, numero, envio_id, cliente_nome, paciente, trabalho, criado_em) values
  (public.u(2), public.u(1), 2, public.u(7), 'Clínica do envio', 'Enviado pela clínica', 'Coroa', now());
insert into public.odo_pedidos(user_id, numero, paciente, trabalho, prazo_inicio, status, arquivado, apagado, aguardando_pendencia)
  select public.u(1), 10 + g, 'Fora ' || g, 'Coroa', public.ini_para(public.util_mais(1)),
         (array['finalizado','entregue','cancelado','orcamento','aguardando','producao','producao','producao'])[g], g = 6, g = 7, g = 8 from generate_series(1, 8) g;
insert into public.odo_pedidos(id, user_id, numero, paciente, trabalho, prazo_inicio) values (public.u(9), public.u(4), 1, 'Do outro lab', 'Coroa', public.ini_para(public.util_mais(1)));

set role authenticated;
select sou(1);
select ok((select string_agg(x->>'numero', ',') from jsonb_array_elements(odo_prazos_perto()) x) = '1,2', 'lista só o que vence logo: do lab e da clínica; sem vencido, longe, pronto, entregue, cancelado, orçamento, parado, arquivado e apagado');
select ok((select string_agg(x->>'cliente', ',') from jsonb_array_elements(odo_prazos_perto()) x) = 'Clínica Exemplo,Clínica do envio', 'mostra o nome do cliente');
select sou(2); select ok(jsonb_array_length(odo_prazos_perto()) = 2, 'equipe do laboratório vê a mesma lista');
select sou(5); select ok(jsonb_array_length(odo_prazos_perto()) = 0, 'equipe desligada não vê');
select sou(3); select ok(jsonb_array_length(odo_prazos_perto()) = 0, 'clínica não vê a lista do laboratório');

-- quem pode responder
select ok(erro($$select odo_prazo_responde(u(1),'vai_dar')$$) = 'sem_acesso', 'clínica não responde pelo laboratório');
select sou(4); select ok(erro($$select odo_prazo_responde(u(1),'vai_dar')$$) = 'sem_acesso', 'outro laboratório é recusado');
select sou(5); select ok(erro($$select odo_prazo_responde(u(1),'vai_dar')$$) = 'sem_acesso', 'equipe desligada é recusada');
select sou(0); select ok(erro($$select odo_prazo_responde(u(1),'vai_dar')$$) = 'sem_acesso', 'sem login é recusado');

-- respostas
select sou(1);
select ok(erro($$select odo_prazo_responde(u(1),'talvez')$$) = 'resposta_invalida', 'resposta desconhecida é recusada');
select ok(erro($$select odo_prazo_responde(u(1),'vai_atrasar')$$) = 'data_invalida', 'atrasar sem data é recusado');
select ok(erro($$select odo_prazo_responde(u(1),'vai_atrasar',util_mais(1))$$) = 'data_invalida', 'nova data igual ao prazo é recusada');
select ok(erro($$select odo_prazo_responde(u(1),'vai_atrasar',current_date+200)$$) = 'data_invalida', 'data longe demais é recusada');
select ok(erro($$select odo_prazo_responde(u(3),'vai_dar')$$) = 'prazo_vencido', 'já venceu: não pode dizer que vai dar');
select ok(erro(format($$select odo_prazo_responde(%L,'vai_dar')$$, (select id from odo_pedidos where numero = 11))) = 'sem_prazo', 'pedido pronto não aceita resposta');
select ok(odo_prazo_responde(u(1), 'vai_dar')->>'prazo_resp' = 'vai_dar', 'vai dar');
select ok((select string_agg(x->>'numero', ',') from jsonb_array_elements(odo_prazos_perto()) x) = '2', 'respondeu: sai da lista');
select ok(odo_prazo_responde(u(1), 'vai_atrasar', util_mais(4))->>'prazo_resp_data' = util_mais(4)::text, 'pode mudar de ideia: vai atrasar, com data');
select sou(2); select ok(odo_prazo_responde(u(2), 'vai_dar')->>'prazo_resp' = 'vai_dar', 'a equipe do laboratório responde');
select sou(1); select ok(jsonb_array_length(odo_prazos_perto()) = 0, 'tudo respondido: lista vazia');
select ok((select prazo = '2027-06-01' and prazo_inicio = ini_para(util_mais(1)) from odo_pedidos where id = u(1)), 'o prazo original não mudou');
select ok(erro($$select odo_pedido_cli(p, null, false) from odo_pedidos p where id = u(1)$$) like 'permission denied%', 'ninguém chama a função interna direto');
set role anon; select ok(erro($$select odo_prazos_perto()$$) like 'permission denied%', 'visitante sem conta não chama nada'); reset role;

-- o que a clínica lê
select ok((select j->>'prazo_resp' = 'vai_atrasar' and j->>'prazo_resp_data' = util_mais(4)::text and j->>'prazo_max' = util_mais(1)::text and (j->>'prazo_logo')::boolean from (select odo_pedido_cli(p, null, false) j from odo_pedidos p where id = u(1)) x), 'clínica lê a resposta e o prazo original');
select ok((select j->>'prazo_resp' = 'vai_dar' and not j ? 'valor' from (select odo_pedido_cli(p, (select enviado_em from odo_ped_env), false) j from odo_pedidos p where id = u(2)) x), 'pedido enviado pela clínica também traz a resposta');
update public.odo_pedidos set prazo_inicio = public.ini_para(public.util_mais(3)) where id = public.u(1);
select ok((select not j ? 'prazo_resp' from (select odo_pedido_cli(p, null, false) j from odo_pedidos p where id = u(1)) x), 'prazo recomeçou: a resposta antiga some');
\echo 'TUDO CERTO'
