-- =====================================================================================
-- 131 · Ideali Odonto · Repetições e ajustes com motivo
-- Vale para todos os laboratórios. Só o laboratório vê: a clínica não recebe estes campos. Nada da Inove.
--
-- O que faz:
--   1. Em odo_pedidos: repeticao (sim, não ou ainda não conferido), motivo, detalhe e quando foi marcado.
--   2. odo_ped_env_responde: quando a clínica já manda o item como ajuste, o pedido nasce marcado (o motivo o laboratório escolhe).
-- O que NÃO faz: não muda valor, comissão, prazo nem etapa, e não apaga nada. Pode rodar mais de uma vez. Depende da 057 e da 068.
-- =====================================================================================
begin;

alter table public.odo_pedidos add column if not exists repeticao boolean;       -- nulo = ninguém disse ainda
alter table public.odo_pedidos add column if not exists repeticao_motivo text;
alter table public.odo_pedidos add column if not exists repeticao_obs text;
alter table public.odo_pedidos add column if not exists repeticao_em timestamptz;

alter table public.odo_pedidos drop constraint if exists odo_pedidos_repeticao_check;
alter table public.odo_pedidos add constraint odo_pedidos_repeticao_check check (
  (repeticao_motivo is null or (repeticao is true and repeticao_motivo in ('cor', 'adaptacao', 'contato', 'outro')))
  and (repeticao_obs is null or (repeticao is true and char_length(repeticao_obs) <= 200)));

-- igual à função que está no banco em 28/12/2026; muda só a coluna repeticao no insert
create or replace function public.odo_ped_env_responde(p_id uuid, p_ok boolean, p_cliente uuid default null, p_motivo text default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare e public.odo_ped_env; lab public.odo_empresas; c public.odo_clientes; it jsonb; ids uuid[] := '{}'; nid uuid; n int := 0; tot int; num int; ds smallint[]; rep boolean;
begin
  select * into e from public.odo_ped_env where id = p_id;
  if e.id is null or e.status <> 'enviado' then raise exception 'Pedido não encontrado'; end if;
  select * into lab from public.odo_empresas where id = e.lab_id and user_id = public.odo_conta();
  if lab.id is null then raise exception 'Sem permissão'; end if;
  if not p_ok then
    update public.odo_ped_env set status = 'recusado', motivo = left(p_motivo, 300), respondido_em = now() where id = p_id;
    return 0;
  end if;
  if p_cliente is not null then
    select * into c from public.odo_clientes where id = p_cliente and user_id = public.odo_conta();
    if c.id is null then raise exception 'Cliente inválido'; end if;
    update public.odo_lab_vinculos set cliente_id = c.id where id = e.vinculo_id;
  else
    select cl.* into c from public.odo_lab_vinculos v join public.odo_clientes cl on cl.id = v.cliente_id and cl.user_id = public.odo_conta()
     where v.id = e.vinculo_id;
  end if;
  tot := greatest(jsonb_array_length(e.itens), 1);
  select coalesce(max(numero), 0) into num from public.odo_pedidos where user_id = public.odo_conta();
  for it in select * from jsonb_array_elements(case when jsonb_array_length(e.itens) = 0 then '[{}]'::jsonb else e.itens end) loop
    n := n + 1; num := num + 1;
    rep := case when it->>'ajuste' = 'true' then true end;
    select coalesce(array_agg(x::smallint), null) into ds from jsonb_array_elements_text(coalesce(it->'dentes','[]'::jsonb)) x where x ~ '^\d{2}$';
    insert into public.odo_pedidos (user_id, numero, cliente_id, cliente_reg, cliente_nome, paciente, tipo, trabalho, descricao, dentes, qtd, cor, material,
                                    sobre_implante, prazo, urgente, status, origem, obs, envio_id, repeticao, repeticao_em)
    values (public.odo_conta(), num, c.id, c.reg, left(coalesce(c.nome, e.dentista_nome), 120), e.paciente,
            case when it->>'tipo' = 'analogico' then 'analogico' else 'cad' end,
            left(coalesce(nullif(it->>'trabalho',''), 'Pedido digital'), 120),
            left('Pedido digital enviado pelo Ideali' || case when tot > 1 then ' (' || n || ' de ' || tot || ')' else '' end ||
                 coalesce(E'\n' || nullif(e.texto_ana,''), '') || coalesce(E'\nObs.: ' || nullif(e.obs,''), ''), 4000),
            case when cardinality(ds) > 0 then ds[1:32] else null end,
            least(greatest(coalesce(nullif(it->>'qtd','')::int, cardinality(ds), 1), 0), 99),
            e.cor, left(it->>'material', 60), coalesce((it->>'sobre_implante')::boolean, false), e.prazo, e.urgente,
            case when it->>'tipo' = 'analogico' then 'producao' else 'desenho' end, 'portal', null, e.id,
            rep, case when rep then now() end)
    returning id into nid;
    ids := ids || nid;
  end loop;
  update public.odo_ped_env set status = 'aceito', respondido_em = now(), lab_pedidos = ids where id = p_id;
  return n;
end $$;
revoke all on function public.odo_ped_env_responde(uuid, boolean, uuid, text) from public, anon;
grant execute on function public.odo_ped_env_responde(uuid, boolean, uuid, text) to authenticated;

commit;
