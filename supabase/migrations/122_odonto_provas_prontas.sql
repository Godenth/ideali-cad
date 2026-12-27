-- 122 · Segunda entrevista (3ª, 4ª... até 10) com o mesmo candidato, e prova pronta na entrevista por vídeo: pergunta de escolher (corrige sozinha), nome da prova e até 20 perguntas. Produto Ideali, para todos.
--   · o candidato nunca recebe a resposta certa nem a nota;
--   · as provas prontas ficam em odo_empresas.dados.testes (sem mudança no banco).
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Precisa da 121. Depois desta, não rodar a 121 sozinha (rode a 121 e a 122, nesta ordem).
begin;
do $$ begin if to_regclass('public.odo_rede_entrevistas') is null then raise exception 'Rode a 121 antes. Nada foi mudado.'; end if; end $$;
-- p_x: {"t":"x|u","p","o":[...],"c":[índices certos]}; p_pv e p_pk: nome da prova e posição da pergunta nela
create or replace function public.odo_entr_manda(p_id uuid, p_x jsonb, p_s int, p_pv text, p_pk int) returns int language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, true); n int := jsonb_array_length(e.prova); u jsonb := e.prova->(n-1); t text := p_x->>'t'; p text := left(btrim(coalesce(p_x->>'p','')),400); o jsonb := '[]'; c jsonb := '[]'; j jsonb;
begin
  if t is null or t not in ('x','u') or p = '' or p_s is null or p_s not in (30,60,120,180,300) then raise exception 'ENTR_PERGUNTA'; end if;
  if t = 'u' then
    if jsonb_typeof(p_x->'o') is distinct from 'array' or jsonb_typeof(p_x->'c') is distinct from 'array' then raise exception 'ENTR_PERGUNTA'; end if;
    select coalesce(jsonb_agg(left(btrim(v),160) order by k),'[]') into o from jsonb_array_elements_text(p_x->'o') with ordinality a(v,k);
    select coalesce(jsonb_agg(distinct (v#>>'{}')::int),'[]') into c from jsonb_array_elements(p_x->'c') b(v) where v#>>'{}' ~ '^[0-7]$' and (v#>>'{}')::int < jsonb_array_length(o);
    if jsonb_array_length(o) not between 2 and 8 or o ? '' or jsonb_array_length(c) = 0 then raise exception 'ENTR_PERGUNTA'; end if;
  end if;
  if public.odo_quest_barra(p||' '||o::text) then raise exception 'ENTR_PERGUNTA'; end if;
  if n >= 20 then raise exception 'ENTR_LIMITE'; end if;
  if u is not null and not u ? 'fim' and now() < (u->>'ini')::timestamptz + make_interval(secs => (u->>'s')::int) then raise exception 'ENTR_ABERTA'; end if;
  j := jsonb_build_object('p', p, 's', p_s, 'ini', now(), 'r', '', 't', t);
  if t = 'u' then j := j || jsonb_build_object('o', o, 'c', c, 'nota', 0); end if;
  if btrim(coalesce(p_pv,'')) <> '' then j := j || jsonb_build_object('pv', left(btrim(p_pv),80), 'pk', greatest(0, least(20, coalesce(p_pk,0)))); end if;
  update public.odo_rede_entrevistas set prova = prova || jsonb_build_array(j) where id = p_id;
  return n;
end $$;
-- a pergunta avulsa de antes continua valendo
create or replace function public.odo_entr_pergunta(p_id uuid, p_p text, p_s int) returns int language sql security definer set search_path to '' as $$
  select public.odo_entr_manda(p_id, jsonb_build_object('t','x','p',p_p), p_s, null, null) $$;

create or replace function public.odo_entr_abre(p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas; dona boolean;
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and auth.uid() in (empresa_user, cand_user);
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  dona := auth.uid() = e.empresa_user;
  if not dona and not (public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)) then raise exception 'ENTR_FECHADA'; end if;
  return jsonb_build_object('aberta', public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id), 'status', e.status, 'dur', e.dur, 'ja_s', case when e.inicio is not null then floor(extract(epoch from now() - e.inicio)) end,
    'prova', (select coalesce(jsonb_agg(case when dona then x.v else x.v - array['nota','c','pv','pk'] end || jsonb_build_object('falta_s', case when x.v ? 'fim' then 0 else greatest(0, ceil(extract(epoch from (x.v->>'ini')::timestamptz - now())) + (x.v->>'s')::int) end) order by x.n), '[]'::jsonb) from jsonb_array_elements(e.prova) with ordinality x(v,n)))
    || case when dona then jsonb_build_object('anota', e.anota) else '{}'::jsonb end;
end $$;

-- 15 segundos de tolerância para a internet. Em pergunta de escolher, a resposta é o número da opção
create or replace function public.odo_entr_responde(p_id uuid, p_i int, p_r text) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas; x jsonb; r text := left(btrim(coalesce(p_r,'')),3000);
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and cand_user = auth.uid() for update;
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  x := case when p_i >= 0 then e.prova->p_i end;
  if not (public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)) or x is null or x ? 'fim' or now() > (x->>'ini')::timestamptz + make_interval(secs => (x->>'s')::int + 15) then raise exception 'ENTR_TEMPO'; end if;
  x := x || jsonb_build_object('r', r, 'fim', now());
  if x->>'t' = 'u' then
    if r <> '' and (r !~ '^[0-7]$' or r::int >= jsonb_array_length(x->'o')) then raise exception 'REDE_RESPONDA'; end if;
    x := x || jsonb_build_object('nota', case when r <> '' and x->'c' @> to_jsonb(r::int) then 1 else 0 end);
  end if;
  update public.odo_rede_entrevistas set prova = jsonb_set(prova, array[p_i::text], x) where id = p_id;
end $$;

-- entrevista feita fica guardada; para a mesma pessoa só pode haver UMA em aberto
alter table public.odo_rede_entrevistas drop constraint if exists odo_rede_entrevistas_contato_id_key;
create unique index if not exists odo_rede_entrevistas_uma_aberta on public.odo_rede_entrevistas (contato_id) where status <> 'feita';
create index if not exists odo_rede_entrevistas_contato on public.odo_rede_entrevistas (contato_id, criado_em);
create or replace function public.odo_entr_convida(p_contato uuid, p_horarios timestamptz[], p_dur int, p_recado text) returns uuid language plpgsql security definer set search_path to '' as $$
declare eu uuid := auth.uid(); c public.odo_rede_contatos; e public.odo_rede_entrevistas; rc text := left(btrim(coalesce(p_recado,'')),300); hs timestamptz[]; v uuid;
begin
  if eu is null or not public.odo_nao_provisoria() then raise exception 'REDE_ENTRAR'; end if;
  select array_agg(distinct h order by h) into hs from unnest(p_horarios) h where h is not null;
  if p_dur is null or p_dur not in (15,30,45,60) or coalesce(array_length(hs,1),0) not between 1 and 3 or hs[1] < now() + interval '5 minutes' or hs[array_length(hs,1)] > now() + interval '31 days' then raise exception 'ENTR_DADOS'; end if;
  if rc ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}' then raise exception 'REDE_CONTATO'; end if;
  perform pg_advisory_xact_lock(hashtext('odo_entr'||eu::text));
  select * into c from public.odo_rede_contatos where id = p_contato and para_user = eu and tipo = 'vaga' and status in ('enviado','aceito');
  if c.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  if to_regprocedure('public.odo_robo(uuid)') is not null and public.odo_robo(c.de_user) then raise exception 'ENTR_ROBO'; end if;
  select * into e from public.odo_rede_entrevistas where contato_id = c.id and status <> 'feita' for update;
  if e.id is null and (select count(*) from public.odo_rede_entrevistas where empresa_user = eu and criado_em > now() - interval '1 day') >= 50 or e.convites >= 10 then raise exception 'ENTR_LIMITE'; end if;
  if e.id is null and (select count(*) from public.odo_rede_entrevistas where contato_id = c.id) >= 10 then raise exception 'ENTR_MUITAS'; end if;
  if exists (select 1 from unnest(hs) h where public.odo_entr_choca(eu, h, p_dur, e.id)) then raise exception 'ENTR_OCUPADO'; end if;
  if e.id is null then
    insert into public.odo_rede_entrevistas (contato_id, empresa_user, cand_user, horarios, dur, recado) values (c.id, eu, c.de_user, hs, p_dur, rc) returning id into v;
  else
    update public.odo_rede_entrevistas set horarios = hs, dur = p_dur, recado = rc, status = 'convidada', quando = null, convites = convites + 1, mexeu_em = now(), visto_emp = true where id = e.id returning id into v;
  end if;
  return v;
end $$;

-- mostra a entrevista em aberto (ou a última feita), o número dela e, para a empresa, as anteriores. O resumo da empresa ganha a nota da prova, quando está tudo corrigido
create or replace function public.odo_entr_resumo(p_contato uuid, p_cand boolean) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', e.id, 'num', (select count(*) from public.odo_rede_entrevistas a where a.contato_id = e.contato_id and a.criado_em <= e.criado_em), 'status', e.status, 'dur', e.dur, 'recado', e.recado, 'quando', e.quando, 'mexeu_em', e.mexeu_em, 'aberta', public.odo_entr_aberta(e), 'em_s', floor(extract(epoch from e.quando - now())),
      'horarios', (select coalesce(jsonb_agg(h order by h), '[]'::jsonb) from unnest(e.horarios) h where e.status = 'convidada' and h > now() and not public.odo_entr_choca(e.empresa_user, h, e.dur, e.id)))
      || case when p_cand then '{}'::jsonb else jsonb_build_object('visto', e.visto_emp, 'np', jsonb_array_length(e.prova), 'anotou', e.anota <> '',
           'pct', (select case when count(*) > 0 and count(x->'nota') = count(*) then round(100 * avg((x->>'nota')::numeric)) end from jsonb_array_elements(e.prova) x),
           'antes', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'num', z.num, 'quando', z.quando, 'pct', z.pct) order by z.num), '[]'::jsonb) from (select a.id, a.quando, a.criado_em, row_number() over (order by a.criado_em) num,
               (select case when count(*) > 0 and count(x->'nota') = count(*) then round(100 * avg((x->>'nota')::numeric)) end from jsonb_array_elements(a.prova) x) pct from public.odo_rede_entrevistas a where a.contato_id = e.contato_id) z where z.id <> e.id)) end
    from public.odo_rede_entrevistas e where e.contato_id = p_contato and case when p_cand then e.cand_user else e.empresa_user end = auth.uid()
   order by (e.status <> 'feita') desc, e.criado_em desc limit 1 $$;

revoke all on function public.odo_entr_resumo(uuid,boolean) from public, anon, authenticated;
revoke all on function public.odo_entr_convida(uuid,timestamptz[],int,text), public.odo_entr_manda(uuid,jsonb,int,text,int), public.odo_entr_pergunta(uuid,text,int), public.odo_entr_abre(uuid), public.odo_entr_responde(uuid,int,text) from public, anon;
grant execute on function public.odo_entr_convida(uuid,timestamptz[],int,text), public.odo_entr_manda(uuid,jsonb,int,text,int), public.odo_entr_pergunta(uuid,text,int), public.odo_entr_abre(uuid), public.odo_entr_responde(uuid,int,text) to authenticated;
commit;
select 'ok: 122 pronta' as resultado;
