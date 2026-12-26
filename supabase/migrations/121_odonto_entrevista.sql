-- 121 · Entrevista por vídeo com chat e prova ao vivo. Produto Ideali, para todos. Nada da Inove.
--   · só quem publicou a vaga convida, e só quem se candidatou a uma vaga dele;
--   · o banco guarda horário, anotações (só a empresa lê) e a prova. Vídeo, voz e chat NÃO são gravados;
--   · o recado e o vídeo passam por um canal privado "entr:<id>", aberto só para os dois e só perto do horário;
--   · o relógio da prova é do servidor.
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Precisa da 119.
-- Para desfazer: rodar de novo a 119 depois da odo_rede_meus_contatos da 118, drop das 2 regras em realtime.messages, das funções odo_entr_* e da tabela.
begin;
do $$ begin if to_regprocedure('public.odo_teste_resumo(uuid,boolean)') is null then raise exception 'Rode a 119 antes. Nada foi mudado.'; end if; end $$;
create table if not exists public.odo_rede_entrevistas (
  id           uuid primary key default gen_random_uuid(),
  contato_id   uuid not null unique references public.odo_rede_contatos(id) on delete cascade,
  empresa_user uuid not null references auth.users(id) on delete cascade,
  cand_user    uuid not null references auth.users(id) on delete cascade,
  horarios     timestamptz[] not null,
  dur          int not null check (dur in (15,30,45,60)),
  recado       text not null default '',
  status       text not null default 'convidada' check (status in ('convidada','marcada','outros','recusada','cancelada','feita')),
  quando       timestamptz,
  convites     int not null default 1,
  inicio       timestamptz,
  anota        text not null default '',
  prova        jsonb not null default '[]'::jsonb, -- [{"p","s":120,"ini","r","fim","nota"}]
  criado_em    timestamptz not null default now(),
  mexeu_em     timestamptz not null default now(),
  visto_emp    boolean not null default true
);
create index if not exists odo_rede_entrevistas_emp on public.odo_rede_entrevistas (empresa_user, status, quando);
create index if not exists odo_rede_entrevistas_cand on public.odo_rede_entrevistas (cand_user, status, quando);
alter table public.odo_rede_entrevistas enable row level security;
revoke all on public.odo_rede_entrevistas from public, anon, authenticated;

create or replace function public.odo_entr_viva(p_contato uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.odo_rede_contatos c where c.id = p_contato and c.status in ('enviado','aceito')) $$;
-- a sala abre 10 minutos antes e fecha 1 hora depois do fim previsto
create or replace function public.odo_entr_aberta(e public.odo_rede_entrevistas) returns boolean language sql stable set search_path to '' as $$
  select coalesce(e.status = 'marcada' and now() between e.quando - interval '10 minutes' and e.quando + make_interval(mins => e.dur + 60), false) $$;
create or replace function public.odo_entr_choca(p_user uuid, p_ini timestamptz, p_dur int, p_menos uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.odo_rede_entrevistas o where p_user in (o.empresa_user, o.cand_user) and o.status = 'marcada' and o.id is distinct from p_menos
     and o.quando < p_ini + make_interval(mins => p_dur) and p_ini < o.quando + make_interval(mins => o.dur)) $$;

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
  select * into e from public.odo_rede_entrevistas where contato_id = c.id for update;
  if e.id is null and (select count(*) from public.odo_rede_entrevistas where empresa_user = eu and criado_em > now() - interval '1 day') >= 50 or e.convites >= 10 then raise exception 'ENTR_LIMITE'; end if;
  if e.status = 'feita' then raise exception 'ENTR_FEITA'; end if;
  if exists (select 1 from unnest(hs) h where public.odo_entr_choca(eu, h, p_dur, e.id)) then raise exception 'ENTR_OCUPADO'; end if;
  insert into public.odo_rede_entrevistas as t (contato_id, empresa_user, cand_user, horarios, dur, recado) values (c.id, eu, c.de_user, hs, p_dur, rc)
  on conflict (contato_id) do update set horarios = excluded.horarios, dur = excluded.dur, recado = excluded.recado, status = 'convidada', quando = null, convites = t.convites + 1, mexeu_em = now(), visto_emp = true
  returning id into v;
  return v;
end $$;

-- o candidato fica com um horário, pede outros ou não quer
create or replace function public.odo_entr_escolhe(p_id uuid, p_quando timestamptz) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas;
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and cand_user = auth.uid();
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  perform pg_advisory_xact_lock(hashtext('odo_entr'||e.empresa_user::text)); perform pg_advisory_xact_lock(hashtext('odo_entrc'||e.cand_user::text));
  select * into e from public.odo_rede_entrevistas where id = p_id for update;
  if e.status <> 'convidada' or not public.odo_entr_viva(e.contato_id) or p_quando is null or not p_quando = any(e.horarios) then raise exception 'ENTR_MUDOU'; end if;
  if p_quando < now() then raise exception 'ENTR_PASSOU'; end if;
  if public.odo_entr_choca(e.empresa_user, p_quando, e.dur, e.id) or public.odo_entr_choca(e.cand_user, p_quando, e.dur, e.id) then raise exception 'ENTR_OCUPADO'; end if;
  update public.odo_rede_entrevistas set status = 'marcada', quando = p_quando, mexeu_em = now(), visto_emp = false where id = p_id;
end $$;
create or replace function public.odo_entr_nao(p_id uuid, p_outros boolean) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.odo_rede_entrevistas set status = case when p_outros then 'outros' else 'recusada' end, quando = null, mexeu_em = now(), visto_emp = false where id = p_id and cand_user = auth.uid() and status in ('convidada','marcada');
  return found;
end $$;
create or replace function public.odo_entr_cancela(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.odo_rede_entrevistas set status = 'cancelada', mexeu_em = now() where id = p_id and empresa_user = auth.uid() and status in ('convidada','marcada','outros');
  return found;
end $$;

create or replace function public.odo_entr_resumo(p_contato uuid, p_cand boolean) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', e.id, 'status', e.status, 'dur', e.dur, 'recado', e.recado, 'quando', e.quando, 'mexeu_em', e.mexeu_em, 'aberta', public.odo_entr_aberta(e), 'em_s', floor(extract(epoch from e.quando - now())),
      'horarios', (select coalesce(jsonb_agg(h order by h), '[]'::jsonb) from unnest(e.horarios) h where e.status = 'convidada' and h > now() and not public.odo_entr_choca(e.empresa_user, h, e.dur, e.id)))
      || case when p_cand then '{}'::jsonb else jsonb_build_object('visto', e.visto_emp, 'np', jsonb_array_length(e.prova), 'anotou', e.anota <> '') end
    from public.odo_rede_entrevistas e where e.contato_id = p_contato and case when p_cand then e.cand_user else e.empresa_user end = auth.uid() $$;
create or replace function public.odo_entr_visto(p_ids uuid[]) returns void language sql security definer set search_path to '' as $$
  update public.odo_rede_entrevistas set visto_emp = true where id = any(p_ids) and empresa_user = auth.uid() $$;

-- abre a sala (os dois) ou o resultado (só a empresa). O candidato nunca recebe nota nem anotação
create or replace function public.odo_entr_abre(p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas; dona boolean;
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and auth.uid() in (empresa_user, cand_user);
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  dona := auth.uid() = e.empresa_user;
  if not dona and not (public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)) then raise exception 'ENTR_FECHADA'; end if;
  return jsonb_build_object('aberta', public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id), 'status', e.status, 'dur', e.dur, 'ja_s', case when e.inicio is not null then floor(extract(epoch from now() - e.inicio)) end,
    'prova', (select coalesce(jsonb_agg(case when dona then x.v else x.v - 'nota' end || jsonb_build_object('falta_s', case when x.v ? 'fim' then 0 else greatest(0, ceil(extract(epoch from (x.v->>'ini')::timestamptz - now())) + (x.v->>'s')::int) end) order by x.n), '[]'::jsonb) from jsonb_array_elements(e.prova) with ordinality x(v,n)))
    || case when dona then jsonb_build_object('anota', e.anota) else '{}'::jsonb end;
end $$;

create or replace function public.odo_entr_dona(p_id uuid, p_aberta boolean) returns public.odo_rede_entrevistas language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas;
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and empresa_user = auth.uid() for update;
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  if p_aberta and not (public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)) then raise exception 'ENTR_FECHADA'; end if;
  return e;
end $$;
create or replace function public.odo_entr_inicia(p_id uuid) returns int language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, true);
begin
  update public.odo_rede_entrevistas set inicio = coalesce(inicio, now()) where id = p_id;
  return floor(extract(epoch from now() - coalesce(e.inicio, now())));
end $$;
create or replace function public.odo_entr_encerra(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, false);
begin
  if e.status not in ('marcada','feita') or now() < e.quando - interval '10 minutes' then raise exception 'ENTR_MUDOU'; end if;
  update public.odo_rede_entrevistas set status = 'feita', mexeu_em = case when status = 'feita' then mexeu_em else now() end where id = p_id;
end $$;
create or replace function public.odo_entr_anota(p_id uuid, p_texto text) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, false);
begin update public.odo_rede_entrevistas set anota = left(coalesce(p_texto,''),4000) where id = p_id; end $$;

-- prova ao vivo: uma pergunta aberta por vez, até 10
create or replace function public.odo_entr_pergunta(p_id uuid, p_p text, p_s int) returns int language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, true); n int := jsonb_array_length(e.prova); u jsonb := e.prova->(n-1); t text := left(btrim(coalesce(p_p,'')),400);
begin
  if t = '' or p_s is null or p_s not in (60,120,180,300) or public.odo_quest_barra(t) then raise exception 'ENTR_PERGUNTA'; end if;
  if n >= 10 then raise exception 'ENTR_LIMITE'; end if;
  if u is not null and not u ? 'fim' and now() < (u->>'ini')::timestamptz + make_interval(secs => (u->>'s')::int) then raise exception 'ENTR_ABERTA'; end if;
  update public.odo_rede_entrevistas set prova = prova || jsonb_build_array(jsonb_build_object('p', t, 's', p_s, 'ini', now(), 'r', '')) where id = p_id;
  return n;
end $$;
-- +1 minuto (p_para = false) ou parar agora (p_para = true): devolve quantos segundos faltam
create or replace function public.odo_entr_tempo(p_id uuid, p_i int, p_para boolean) returns int language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, true); x jsonb := e.prova->p_i; s int; ja int;
begin
  if p_i is null or p_i < 0 or p_i <> jsonb_array_length(e.prova) - 1 or x ? 'fim' then raise exception 'ENTR_MUDOU'; end if;
  ja := floor(extract(epoch from now() - (x->>'ini')::timestamptz)); s := (x->>'s')::int;
  if ja >= s then raise exception 'ENTR_MUDOU'; end if;
  s := case when p_para then greatest(1, ja) else least(1800, s + 60) end;
  update public.odo_rede_entrevistas set prova = jsonb_set(prova, array[p_i::text,'s'], to_jsonb(s)) where id = p_id;
  return greatest(0, s - ja);
end $$;
-- 15 segundos de tolerância para a internet
create or replace function public.odo_entr_responde(p_id uuid, p_i int, p_r text) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas; x jsonb;
begin
  select * into e from public.odo_rede_entrevistas where id = p_id and cand_user = auth.uid() for update;
  if e.id is null then raise exception 'ENTR_NAO_ACHEI'; end if;
  x := case when p_i >= 0 then e.prova->p_i end;
  if not (public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)) or x is null or x ? 'fim' or now() > (x->>'ini')::timestamptz + make_interval(secs => (x->>'s')::int + 15) then raise exception 'ENTR_TEMPO'; end if;
  update public.odo_rede_entrevistas set prova = jsonb_set(prova, array[p_i::text], x || jsonb_build_object('r', left(btrim(coalesce(p_r,'')),3000), 'fim', now())) where id = p_id;
end $$;
create or replace function public.odo_entr_nota(p_id uuid, p_i int, p_nota numeric) returns void language plpgsql security definer set search_path to '' as $$
declare e public.odo_rede_entrevistas := public.odo_entr_dona(p_id, false); x jsonb := case when p_i >= 0 then e.prova->p_i end;
begin
  if x is null or (p_nota is not null and p_nota not in (0,0.5,1)) then raise exception 'ENTR_DADOS'; end if;
  update public.odo_rede_entrevistas set prova = jsonb_set(prova, array[p_i::text], case when p_nota is null then x - 'nota' else x || jsonb_build_object('nota', p_nota) end) where id = p_id;
end $$;

-- quem pode usar o canal da sala
create or replace function public.odo_entr_canal(p_topico text) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(p_topico like 'entr:%' and public.odo_nao_provisoria() and exists (select 1 from public.odo_rede_entrevistas e where 'entr:'||e.id::text = p_topico and auth.uid() in (e.empresa_user, e.cand_user) and public.odo_entr_aberta(e) and public.odo_entr_viva(e.contato_id)), false) $$;
drop policy if exists odo_entr_ouvir on realtime.messages;
create policy odo_entr_ouvir on realtime.messages for select to authenticated using (realtime.messages.extension = 'broadcast' and public.odo_entr_canal((select realtime.topic())));
drop policy if exists odo_entr_falar on realtime.messages;
create policy odo_entr_falar on realtime.messages for insert to authenticated with check (realtime.messages.extension = 'broadcast' and public.odo_entr_canal((select realtime.topic())));

-- a lista de contatos passa a trazer o resumo da entrevista
do $do$
declare d text; de text := '''teste'', case when c.tipo = ''vaga'' then public.odo_teste_resumo(c.id, c.eu_enviei) end,'; para text := de || ' ''entr'', case when c.tipo = ''vaga'' then public.odo_entr_resumo(c.id, c.eu_enviei) end,';
begin
  d := pg_get_functiondef('public.odo_rede_meus_contatos()'::regprocedure);
  if position(para in d) = 0 then
    if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_rede_meus_contatos está diferente do esperado. Nada foi mudado.'; end if;
    execute replace(d, de, para);
  end if;
end $do$;

revoke all on function public.odo_entr_viva(uuid), public.odo_entr_aberta(public.odo_rede_entrevistas), public.odo_entr_choca(uuid,timestamptz,int,uuid), public.odo_entr_resumo(uuid,boolean), public.odo_entr_dona(uuid,boolean) from public, anon, authenticated;
revoke all on function public.odo_entr_convida(uuid,timestamptz[],int,text), public.odo_entr_escolhe(uuid,timestamptz), public.odo_entr_nao(uuid,boolean), public.odo_entr_cancela(uuid), public.odo_entr_visto(uuid[]), public.odo_entr_abre(uuid), public.odo_entr_inicia(uuid), public.odo_entr_encerra(uuid), public.odo_entr_anota(uuid,text), public.odo_entr_pergunta(uuid,text,int), public.odo_entr_tempo(uuid,int,boolean), public.odo_entr_responde(uuid,int,text), public.odo_entr_nota(uuid,int,numeric), public.odo_entr_canal(text) from public, anon;
grant execute on function public.odo_entr_convida(uuid,timestamptz[],int,text), public.odo_entr_escolhe(uuid,timestamptz), public.odo_entr_nao(uuid,boolean), public.odo_entr_cancela(uuid), public.odo_entr_visto(uuid[]), public.odo_entr_abre(uuid), public.odo_entr_inicia(uuid), public.odo_entr_encerra(uuid), public.odo_entr_anota(uuid,text), public.odo_entr_pergunta(uuid,text,int), public.odo_entr_tempo(uuid,int,boolean), public.odo_entr_responde(uuid,int,text), public.odo_entr_nota(uuid,int,numeric), public.odo_entr_canal(text) to authenticated;
commit;
select 'ok: 121 pronta' as resultado;
