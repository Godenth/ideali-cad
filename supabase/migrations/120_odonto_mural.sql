-- 120 · Mural da Rede: trabalhos do portfólio no Início do celular. Produto Ideali, para todos.
--   · só entra quem está com o perfil visível e o portfólio ligado; uma publicação por pessoa, com os 5 trabalhos mais novos;
--   · o nome só vai se a pessoa escolheu mostrar; nunca vai telefone;
--   · denúncia: some na hora para quem denunciou; some para todos com 3 contas diferentes ou 1 da conta master. No perfil da pessoa continua.
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Precisa da 116. Não depende da 119.
-- Para desfazer: drop das funções odo_rede_mural e odo_rede_denuncia e da tabela odo_rede_denuncias.
begin;
do $$ begin if to_regprocedure('public.odo_port_ve(text)') is null then raise exception 'Rode a 116 antes. Nada foi mudado.'; end if; end $$;
create table if not exists public.odo_rede_denuncias (
  arquivo   text not null,
  quem      uuid not null references auth.users(id) on delete cascade,
  master    boolean not null default false,
  criado_em timestamptz not null default now(),
  primary key (arquivo, quem)
);
alter table public.odo_rede_denuncias enable row level security;
revoke all on public.odo_rede_denuncias from public, anon, authenticated;

create or replace function public.odo_rede_mural() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('id', z.cod, 'eu', z.user_id = auth.uid(), 'prof', z.prof, 'cargo', z.cargo, 'nome', case when (z.vis->>'nome')::boolean then z.nome end,
             'cidade', case when (z.vis->>'cidade')::boolean then z.cidade end, 'uf', z.uf, 'quando', z.quando, 'n', z.n, 'itens', z.itens) order by z.quando desc)
      from (select p.user_id, 'P'||lpad((abs(hashtext(p.user_id::text)) % 10000)::text,4,'0') cod, p.prof, p.cargo, p.nome, p.cidade, p.uf, p.vis, max(i.em) quando, count(*) n,
                   jsonb_agg(jsonb_build_object('t', i.x->>'t', 'p', i.x->>'p', 'c', coalesce(i.x->>'c',''), 'l', left(coalesce(i.x->>'l',''),80)) order by i.em desc) filter (where i.pos <= 5) itens
              from public.odo_perfis p
              cross join lateral (select e.x, o.created_at em, row_number() over (order by o.created_at desc, o.name) pos
                                    from jsonb_array_elements(p.portfolio) e(x)
                                    join storage.objects o on o.bucket_id = 'odonto-portfolio' and o.name = e.x->>'p'
                                   where split_part(e.x->>'p','/',1) = p.user_id::text
                                     and not exists (select 1 from public.odo_rede_denuncias d where d.arquivo = e.x->>'p' group by d.arquivo having bool_or(d.quem = auth.uid()) or bool_or(d.master) or count(*) >= 3)) i
             where p.aberto and public.odo_par(p.user_id) and coalesce((p.vis->>'portfolio')::boolean, true) and p.portfolio <> '[]'::jsonb
             group by p.user_id order by max(i.em) desc limit 30) z), '[]'::jsonb) end $$;

create or replace function public.odo_rede_denuncia(p_arquivo text) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null or not public.odo_nao_provisoria() then raise exception 'REDE_ENTRAR'; end if;
  if split_part(p_arquivo,'/',1) = auth.uid()::text or not public.odo_port_ve(p_arquivo) then return false; end if;
  if (select count(*) from public.odo_rede_denuncias where quem = auth.uid() and criado_em > now() - interval '1 day') >= 30 then raise exception 'REDE_LIMITE'; end if;
  insert into public.odo_rede_denuncias (arquivo, quem, master) values (p_arquivo, auth.uid(), coalesce(public.admin_seguro(), false)) on conflict do nothing;
  return true;
end $$;
revoke all on function public.odo_rede_mural(), public.odo_rede_denuncia(text) from public, anon;
grant execute on function public.odo_rede_mural(), public.odo_rede_denuncia(text) to authenticated;
commit;
select 'ok: 120 pronta' as resultado;
