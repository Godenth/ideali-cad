-- =====================================================================
-- 110 · Ideali CAD · Mika: conta o uso da inteligência artificial por mês
-- Serve só para o LIMITE de gasto. Não guarda texto, foto nem explicação.
-- Quem grava é a função mika-escreve (service role). A pessoa só lê o dela.
-- Pode rodar mais de uma vez. Rodar o ARQUIVO INTEIRO.
-- =====================================================================
create table if not exists public.mika_ia_uso (
  user_id    uuid not null references auth.users(id) on delete cascade,
  mes        date not null,
  pedidos    int not null default 0,
  entrada    bigint not null default 0,
  saida      bigint not null default 0,
  usd        numeric(10,5) not null default 0,
  atualizado timestamptz not null default now(),
  primary key (user_id, mes)
);
alter table public.mika_ia_uso enable row level security;
revoke all on public.mika_ia_uso from anon, authenticated;
grant select on public.mika_ia_uso to authenticated;
grant all on public.mika_ia_uso to service_role;
drop policy if exists mika_ia_ler on public.mika_ia_uso;
create policy mika_ia_ler on public.mika_ia_uso for select to authenticated
  using (user_id = (select auth.uid()));

-- reserva um pedido ANTES de chamar a IA; devolve false se o limite do mês acabou
create or replace function public.mika_ia_reserva(p_user uuid, p_pedidos int, p_usd numeric)
returns boolean language plpgsql security definer set search_path = '' as $$
declare m date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date; ok boolean;
begin
  insert into public.mika_ia_uso (user_id, mes) values (p_user, m) on conflict do nothing;
  update public.mika_ia_uso set pedidos = pedidos + 1, atualizado = now()
   where user_id = p_user and mes = m and pedidos < p_pedidos and usd < p_usd
  returning true into ok;
  return coalesce(ok, false);
end $$;

-- soma o gasto depois da resposta; devolve o total do mês em dólar
create or replace function public.mika_ia_soma(p_user uuid, p_entrada bigint, p_saida bigint, p_usd numeric)
returns numeric language sql security definer set search_path = '' as $$
  update public.mika_ia_uso
     set entrada = entrada + greatest(p_entrada, 0), saida = saida + greatest(p_saida, 0),
         usd = usd + greatest(p_usd, 0), atualizado = now()
   where user_id = p_user and mes = date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
  returning usd;
$$;
revoke all on function public.mika_ia_reserva(uuid, int, numeric) from public, anon, authenticated;
revoke all on function public.mika_ia_soma(uuid, bigint, bigint, numeric) from public, anon, authenticated;
grant execute on function public.mika_ia_reserva(uuid, int, numeric) to service_role;
grant execute on function public.mika_ia_soma(uuid, bigint, bigint, numeric) to service_role;

select 'ok: 110 pronta' as resultado;
