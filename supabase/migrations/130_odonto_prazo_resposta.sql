-- =====================================================================================
-- 130 · Ideali Odonto · Prazo do laboratório: "Vai dar" ou "Vai atrasar"
-- Vale para todos os laboratórios e clínicas. Nada da Inove.
--
-- O que faz:
--   1. Guarda a resposta no pedido (odo_pedidos), que serve para pedido enviado pela clínica
--      e para pedido lançado pelo laboratório.
--   2. odo_prazos_perto(): lista, para o laboratório, os pedidos que vencem hoje ou no próximo dia útil
--      e ainda não foram respondidos. Pedido já vencido não entra.
--   3. odo_prazo_responde(): o laboratório dono do pedido (ou a equipe dele) responde.
--   4. A clínica passa a ler a resposta (odo_pedido_cli, usada por odo_clinica_pedidos).
--
-- O que NÃO faz: não muda o prazo original (prazo, prazo_inicio) nem a etapa, e não apaga nada.
-- Pode rodar mais de uma vez. Depende da 074 e da 098.
-- =====================================================================================
begin;

-- ---------- 1. Onde a resposta fica ----------
alter table public.odo_pedidos add column if not exists prazo_resp text;
alter table public.odo_pedidos add column if not exists prazo_resp_data date;
alter table public.odo_pedidos add column if not exists prazo_resp_em timestamptz;
-- o prazo que estava valendo quando o laboratório respondeu: se o prazo recomeçar
-- (pendência resolvida), a resposta antiga deixa de valer e o aviso volta sozinho
alter table public.odo_pedidos add column if not exists prazo_resp_max date;

alter table public.odo_pedidos drop constraint if exists odo_pedidos_prazo_resp_check;
alter table public.odo_pedidos add constraint odo_pedidos_prazo_resp_check check (
  (prazo_resp is null     and prazo_resp_data is null     and prazo_resp_em is null     and prazo_resp_max is null) or
  (prazo_resp = 'vai_dar' and prazo_resp_data is null     and prazo_resp_em is not null and prazo_resp_max is not null) or
  (prazo_resp = 'vai_atrasar' and prazo_resp_data is not null and prazo_resp_em is not null and prazo_resp_max is not null
                          and prazo_resp_data > prazo_resp_max));

-- ---------- 2. Contas de prazo ----------
-- vence hoje (até as 18h, horário de Brasília) ou no próximo dia útil
create or replace function public.odo_prazo_logo(p_max date, p_agora timestamptz default now()) returns boolean
language plpgsql stable set search_path = '' as $$
declare loc timestamp := p_agora at time zone 'America/Sao_Paulo'; prox date;
begin
  if p_max is null or loc is null or loc >= p_max + time '18:00' then return false; end if;
  prox := loc::date;
  loop prox := prox + 1; exit when public.odo_dia_util(prox); end loop;
  return p_max <= prox;
end $$;

-- último dia do prazo de um pedido (mesma conta de odo_pedido_cli). Nulo: encerrado, orçamento ou parado por pendência
create or replace function public.odo_pedido_prazo_max(p public.odo_pedidos, p_inicio timestamptz) returns date
language plpgsql stable set search_path = '' as $$
declare et text; fx int[];
begin
  if p.apagado is true or coalesce(p.aguardando_pendencia, false) then return null; end if;
  et := public.odo_etapa(p.status, p.tipo, p.desenho_feito, p.enviado_inove, p.em_maquiagem, p.arquivado);
  if et is null or et not in ('Desenho CAD', 'Desenhado', 'Em produção', 'Enviado para fresagem', 'Maquiagem') then return null; end if;
  fx := public.odo_prazo_faixa(coalesce(p.trabalho, '') || ' ' || coalesce(p.material, ''));
  return public.odo_prazo_dia(coalesce(p.prazo_inicio, p_inicio, p.criado_em), fx[2]);
end $$;

revoke all on function public.odo_prazo_logo(date, timestamptz) from public, anon, authenticated;
revoke all on function public.odo_pedido_prazo_max(public.odo_pedidos, timestamptz) from public, anon, authenticated;

-- ---------- 3. Laboratório: o que vence logo e ainda não foi respondido ----------
create or replace function public.odo_prazos_perto() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id, 'numero', x.numero, 'paciente', x.paciente, 'trabalho', x.trabalho,
           'dentes', to_jsonb(coalesce(x.dentes, '{}'::smallint[])), 'cliente', x.cliente, 'prazo_max', x.pmax)
           order by x.pmax, x.numero), '[]'::jsonb)
  from (
    select p.id, p.numero, p.paciente, p.trabalho, p.dentes, coalesce(c.nome, p.cliente_nome) as cliente,
           p.prazo_resp_max, public.odo_pedido_prazo_max(p, coalesce(e.prazo_inicio, e.enviado_em)) as pmax
      from public.odo_pedidos p
      left join public.odo_ped_env e on e.id = p.envio_id
      left join public.odo_clientes c on c.id = p.cliente_id and c.user_id = p.user_id
     where p.user_id = (select public.odo_conta())
       and p.status in ('desenho', 'producao')
       and p.apagado is not true and p.arquivado is not true
  ) x
  where public.odo_prazo_logo(x.pmax) and x.prazo_resp_max is distinct from x.pmax;
$$;
revoke all on function public.odo_prazos_perto() from public, anon;
grant execute on function public.odo_prazos_perto() to authenticated;

-- ---------- 4. Laboratório: responder ----------
-- erros: sem_acesso · resposta_invalida · sem_prazo (encerrado ou parado) · prazo_vencido · data_invalida
create or replace function public.odo_prazo_responde(p_id uuid, p_resp text, p_data date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.odo_pedidos; ini timestamptz; mx date; loc timestamp := now() at time zone 'America/Sao_Paulo';
begin
  if auth.uid() is null then raise exception 'sem_acesso'; end if;
  if p_resp is null or p_resp not in ('vai_dar', 'vai_atrasar') then raise exception 'resposta_invalida'; end if;

  select * into p from public.odo_pedidos where id = p_id and user_id = public.odo_conta() and apagado is not true for update;
  if p.id is null then raise exception 'sem_acesso'; end if;

  select coalesce(e.prazo_inicio, e.enviado_em) into ini from public.odo_ped_env e where e.id = p.envio_id;
  mx := public.odo_pedido_prazo_max(p, ini);
  if mx is null then raise exception 'sem_prazo'; end if;

  if p_resp = 'vai_dar' then
    if loc >= mx + time '18:00' then raise exception 'prazo_vencido'; end if;
    p_data := null;
  elsif p_data is null or p_data <= mx or p_data < loc::date or p_data > loc::date + 90 then
    raise exception 'data_invalida';
  end if;

  update public.odo_pedidos
     set prazo_resp = p_resp, prazo_resp_data = p_data, prazo_resp_em = now(), prazo_resp_max = mx
   where id = p.id;
  return jsonb_build_object('id', p.id, 'prazo_resp', p_resp, 'prazo_resp_data', p_data, 'prazo_max', mx);
end $$;
revoke all on function public.odo_prazo_responde(uuid, text, date) from public, anon;
grant execute on function public.odo_prazo_responde(uuid, text, date) to authenticated;

-- ---------- 5. Clínica: a resposta vai junto do pedido ----------
-- Igual à função que está no banco em 28/12/2026, com 4 campos a mais no bloco do prazo:
-- prazo_logo, prazo_resp, prazo_resp_data e prazo_resp_em (só quando a resposta é do prazo atual)
create or replace function public.odo_pedido_cli(p public.odo_pedidos, p_inicio timestamptz, p_valor boolean) returns jsonb
language plpgsql stable set search_path = '' as $$
declare et text; aberto boolean; parado boolean; fx int[]; ini timestamptz; mx date; j jsonb;
begin
  et := public.odo_etapa(p.status, p.tipo, p.desenho_feito, p.enviado_inove, p.em_maquiagem, p.arquivado);
  parado := coalesce(et = 'Aguardando informação', false) or coalesce(p.aguardando_pendencia, false);
  aberto := coalesce(et in ('Desenho CAD', 'Desenhado', 'Em produção', 'Enviado para fresagem', 'Maquiagem', 'Aguardando informação'), false);
  j := jsonb_build_object(
    'id', p.id, 'numero', p.numero, 'paciente', p.paciente, 'trabalho', p.trabalho, 'material', p.material,
    'sobre_implante', p.sobre_implante, 'dentes', to_jsonb(coalesce(p.dentes, '{}'::smallint[])), 'qtd', p.qtd, 'cor', p.cor,
    'tipo', p.tipo, 'urgente', p.urgente, 'status', p.status, 'etapa', et, 'aberto', aberto, 'parado', parado,
    'falta_info', case when parado then p.falta_info end, 'enviado_inove', p.enviado_inove,
    'aguardando_pendencia', p.aguardando_pendencia, 'motivo_pendencia', p.motivo_pendencia,
    'pendencia_aguardando_conferencia', p.pendencia_aguardando_conferencia,
    'criado_em', p.criado_em, 'finalizado_em', p.finalizado_em, 'entregue_em', p.entregue_em, 'atualizado_em', p.atualizado_em);
  if aberto and not parado then
    ini := coalesce(p.prazo_inicio, p_inicio, p.criado_em);
    fx := public.odo_prazo_faixa(coalesce(p.trabalho, '') || ' ' || coalesce(p.material, ''));
    mx := public.odo_prazo_dia(ini, fx[2]);
    j := j || jsonb_build_object('prazo_inicio', ini, 'faixa', to_jsonb(fx),
                                 'prazo_min', public.odo_prazo_dia(ini, fx[1]), 'prazo_max', mx,
                                 'prazo_logo', public.odo_prazo_logo(mx));
    if p.prazo_resp is not null and p.prazo_resp_max = mx then
      j := j || jsonb_build_object('prazo_resp', p.prazo_resp, 'prazo_resp_data', p.prazo_resp_data, 'prazo_resp_em', p.prazo_resp_em);
    end if;
  end if;
  if p_valor then j := j || jsonb_build_object('valor', p.valor); end if;
  return j;
end $$;
revoke all on function public.odo_pedido_cli(public.odo_pedidos, timestamptz, boolean) from public, anon, authenticated;

commit;

-- Conferência depois de rodar (só leitura): tem que dar 4 e 2
-- select (select count(*) from information_schema.columns where table_schema='public' and table_name='odo_pedidos' and column_name like 'prazo_resp%') as colunas,
--        (select count(*) from pg_proc where proname in ('odo_prazos_perto','odo_prazo_responde')) as funcoes;
