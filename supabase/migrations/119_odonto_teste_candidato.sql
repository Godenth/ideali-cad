-- 119 · Teste detalhado com prazo para os candidatos escolhidos. Produto Ideali, para todos.
--   · só quem publicou a vaga (o dono da empresa) manda, e só para quem se candidatou a uma vaga dele;
--   · o candidato só vê as perguntas depois de começar, e nunca vê a resposta certa nem a nota;
--   · a empresa só vê as respostas e os arquivos depois da entrega ou do fim do prazo;
--   · o relógio é do servidor. Arquivos na pasta PRIVADA odonto-teste/<candidato>/<teste>/...
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Precisa da 118.
-- Para desfazer: rodar de novo a 118 depois da odo_rede_meus_contatos da 112 e da odo_robos_anda da 115, drop das funções odo_teste_* e odo_robos_testes, das 3 regras do storage e da tabela.
begin;
do $$ begin if to_regprocedure('public.odo_quest_barra(text)') is null then raise exception 'Rode a 118 antes. Nada foi mudado.'; end if; end $$;
create table if not exists public.odo_rede_testes (
  id           uuid primary key default gen_random_uuid(),
  contato_id   uuid not null unique references public.odo_rede_contatos(id) on delete cascade,
  empresa_user uuid not null references auth.users(id) on delete cascade,
  cand_user    uuid not null references auth.users(id) on delete cascade,
  q            jsonb not null,            -- [{"t":"u|x|f","p","o","c","pt"}]
  recado       text not null default '',
  prazo        timestamptz not null,
  tempo        int check (tempo in (30,60)),
  status       text not null default 'enviado' check (status in ('enviado','fazendo','entregue','recusado')),
  resp         jsonb not null default '{}'::jsonb, -- {"0":[1],"2":"texto","3":["caminho"]}
  notas        jsonb not null default '{}'::jsonb, -- {"2":0.5}
  criado_em    timestamptz not null default now(),
  inicio       timestamptz,
  mexeu_em     timestamptz,
  fim_em       timestamptz,
  visto_em     timestamptz
);
create index if not exists odo_rede_testes_emp on public.odo_rede_testes (empresa_user, criado_em desc);
create index if not exists odo_rede_testes_cand on public.odo_rede_testes (cand_user, status);
alter table public.odo_rede_testes enable row level security;
revoke all on public.odo_rede_testes from public, anon, authenticated;

-- só pergunta completa e permitida: até 10
create or replace function public.odo_teste_limpa(q jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('t',b.t,'p',b.p,'o',b.o,'c',b.c,'pt',b.pt) order by b.n), '[]'::jsonb) from (
    select a.*, case when a.t <> 'u' then '[]'::jsonb else coalesce((select jsonb_agg(distinct (v#>>'{}')::int) from jsonb_array_elements(case when jsonb_typeof(a.x->'c')='array' then a.x->'c' else '[]'::jsonb end) c(v)
             where v#>>'{}' ~ '^[0-7]$' and (v#>>'{}')::int < jsonb_array_length(a.o)), '[]'::jsonb) end c
      from (select i.n, i.x, i.x->>'t' t, left(btrim(coalesce(i.x->>'p','')),400) p, case when i.x->>'pt' ~ '^[1-5]$' then (i.x->>'pt')::int else 2 end pt,
                   case when i.x->>'t' <> 'u' then '[]'::jsonb else coalesce((select jsonb_agg(left(btrim(o.v),160) order by o.k) from jsonb_array_elements_text(case when jsonb_typeof(i.x->'o')='array' then i.x->'o' else '[]'::jsonb end) with ordinality o(v,k) where o.k <= 8), '[]'::jsonb) end o
              from jsonb_array_elements(case when jsonb_typeof(q)='array' then q else '[]'::jsonb end) with ordinality i(x,n) where i.n <= 10 and jsonb_typeof(i.x) = 'object') a) b
   where b.p <> '' and (b.t in ('x','f') or (b.t = 'u' and jsonb_array_length(b.o) >= 2 and jsonb_array_length(b.c) >= 1)) and not public.odo_quest_barra(b.p||' '||(b.o)::text) $$;
create or replace function public.odo_teste_fim(t public.odo_rede_testes) returns timestamptz language sql immutable set search_path to '' as $$
  select case when t.tempo is not null and t.inicio is not null then least(t.prazo, t.inicio + make_interval(mins => t.tempo)) else t.prazo end $$;
create or replace function public.odo_teste_18h(p_base date, p_dias int) returns timestamptz language sql stable set search_path to '' as $$ select ((p_base + p_dias)::timestamp + interval '18 hours') at time zone 'America/Sao_Paulo' $$;

-- pontos: escolher corrige sozinho; escrever e foto dependem da nota. Sem resposta vale zero e não espera correção
create or replace function public.odo_teste_conta(q jsonb, r jsonb, n jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select jsonb_build_object('pts', round(sum(z.pts),1), 'tot', sum(z.pt), 'falta', count(*) filter (where z.pts is null), 'pct', case when count(*) filter (where z.pts is null) = 0 then round(100 * sum(z.pts) / sum(z.pt)) end) from (
    select (x->>'pt')::numeric pt, case when r->(i-1)::text is null then 0 when x->>'t' = 'u' then case when x->'c' @> (r->(i-1)::text) then (x->>'pt')::numeric else 0 end else (n->>(i-1)::text)::numeric * (x->>'pt')::numeric end pts
      from jsonb_array_elements(q) with ordinality e(x,i)) z $$;

create or replace function public.odo_teste_envia(p_contatos uuid[], p_q jsonb, p_recado text, p_dias int, p_tempo int) returns int language plpgsql security definer set search_path to '' as $$
declare eu uuid := auth.uid(); lq jsonb := public.odo_teste_limpa(p_q); rc text := left(btrim(coalesce(p_recado,'')),300); k int;
begin
  if eu is null or not public.odo_nao_provisoria() then raise exception 'REDE_ENTRAR'; end if;
  if jsonb_array_length(lq) = 0 or jsonb_typeof(p_q) <> 'array' or jsonb_array_length(lq) <> jsonb_array_length(p_q) then raise exception 'TESTE_PERGUNTAS'; end if;
  if p_dias is null or p_dias not in (1,2,5,7) or (p_tempo is not null and p_tempo not in (30,60)) or coalesce(array_length(p_contatos,1),0) not between 1 and 50 then raise exception 'TESTE_DADOS'; end if;
  if rc ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}' then raise exception 'REDE_CONTATO'; end if;
  perform pg_advisory_xact_lock(hashtext('odo_teste'||eu::text));
  if (select count(*) from public.odo_rede_testes where empresa_user = eu and criado_em > now() - interval '1 day') + array_length(p_contatos,1) > 100 then raise exception 'TESTE_LIMITE'; end if;
  insert into public.odo_rede_testes (contato_id, empresa_user, cand_user, q, recado, prazo, tempo)
  select c.id, eu, c.de_user, lq, rc, public.odo_teste_18h((now() at time zone 'America/Sao_Paulo')::date, p_dias), p_tempo
    from public.odo_rede_contatos c where c.id = any(p_contatos) and c.para_user = eu and c.tipo = 'vaga' and c.status in ('enviado','aceito')
  on conflict (contato_id) do nothing;
  get diagnostics k = row_count; return k;
end $$;

-- mais prazo para quem ainda não entregou; se o tempo do relógio acabou, ele começa de novo e as respostas ficam
create or replace function public.odo_teste_prazo(p_ids uuid[], p_dias int) returns int language plpgsql security definer set search_path to '' as $$
declare k int;
begin
  if auth.uid() is null or p_dias is null or p_dias not in (1,2,5,7) then raise exception 'TESTE_DADOS'; end if;
  update public.odo_rede_testes t set inicio = case when t.inicio is not null and now() >= public.odo_teste_fim(t) then now() else t.inicio end,
         prazo = least(public.odo_teste_18h(greatest((now() at time zone 'America/Sao_Paulo')::date, (t.prazo at time zone 'America/Sao_Paulo')::date), p_dias), t.criado_em + interval '60 days'), visto_em = null
   where t.id = any(p_ids) and t.empresa_user = auth.uid() and t.status in ('enviado','fazendo');
  get diagnostics k = row_count; return k;
end $$;

-- o que cada lado pode saber sem abrir
create or replace function public.odo_teste_resumo(p_contato uuid, p_cand boolean) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', t.id, 'status', t.status, 'n', jsonb_array_length(t.q), 'feitas', (select count(*) from jsonb_object_keys(t.resp)), 'prazo', t.prazo, 'tempo', t.tempo, 'fim', public.odo_teste_fim(t), 'acabou', now() >= public.odo_teste_fim(t), 'criado_em', t.criado_em, 'inicio', t.inicio, 'fim_em', t.fim_em)
      || case when p_cand then jsonb_build_object('recado', t.recado) else jsonb_build_object('visto', t.visto_em is not null) || case when t.status = 'entregue' or (t.status = 'fazendo' and now() >= public.odo_teste_fim(t)) then public.odo_teste_conta(t.q, t.resp, t.notas) else '{}'::jsonb end end
    from public.odo_rede_testes t where t.contato_id = p_contato and case when p_cand then t.cand_user else t.empresa_user end = auth.uid() $$;

create or replace function public.odo_teste_abre(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.odo_rede_testes;
begin
  select * into t from public.odo_rede_testes where id = p_id and auth.uid() in (empresa_user, cand_user);
  if t.id is null then raise exception 'TESTE_NAO_ACHEI'; end if;
  if auth.uid() = t.empresa_user then
    if t.status = 'entregue' or (t.status = 'fazendo' and now() >= public.odo_teste_fim(t)) then
      update public.odo_rede_testes set visto_em = coalesce(visto_em, now()) where id = t.id;
      return jsonb_build_object('q', t.q, 'resp', t.resp, 'notas', t.notas, 'conta', public.odo_teste_conta(t.q, t.resp, t.notas));
    end if;
    return jsonb_build_object('q', t.q);
  end if;
  if t.status = 'enviado' then return jsonb_build_object('n', jsonb_array_length(t.q)); end if;
  return jsonb_build_object('q', (select jsonb_agg(jsonb_build_object('t',x->'t','p',x->'p','o',x->'o') order by i) from jsonb_array_elements(t.q) with ordinality e(x,i)), 'resp', t.resp, 'falta_s', floor(extract(epoch from public.odo_teste_fim(t) - now())));
end $$;

create or replace function public.odo_teste_comeca(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  update public.odo_rede_testes t set status = 'fazendo', inicio = now(), mexeu_em = now() where t.id = p_id and t.cand_user = auth.uid() and t.status = 'enviado' and now() < t.prazo
     and exists (select 1 from public.odo_rede_contatos c where c.id = t.contato_id and c.status in ('enviado','aceito'));
  if not found and not exists (select 1 from public.odo_rede_testes t where t.id = p_id and t.cand_user = auth.uid() and t.status = 'fazendo' and now() < public.odo_teste_fim(t)) then raise exception 'TESTE_ACABOU'; end if;
  return public.odo_teste_abre(p_id);
end $$;

-- guarda uma resposta por vez (nulo apaga). 20 segundos de tolerância para a internet
create or replace function public.odo_teste_responde(p_id uuid, p_i int, p_r jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare t public.odo_rede_testes; x jsonb;
begin
  select * into t from public.odo_rede_testes where id = p_id and cand_user = auth.uid() for update;
  if t.id is null then raise exception 'TESTE_NAO_ACHEI'; end if;
  if t.status <> 'fazendo' or now() >= public.odo_teste_fim(t) + interval '20 seconds' then raise exception 'TESTE_ACABOU'; end if;
  x := t.q->p_i; if p_i is null or p_i < 0 or x is null then raise exception 'REDE_RESPONDA'; end if;
  if p_r is null or jsonb_typeof(p_r) = 'null' or p_r in ('""'::jsonb,'[]'::jsonb) then update public.odo_rede_testes set resp = resp - p_i::text, mexeu_em = now() where id = p_id; return; end if;
  if x->>'t' = 'x' then
    if jsonb_typeof(p_r) <> 'string' then raise exception 'REDE_RESPONDA'; end if; p_r := to_jsonb(left(btrim(p_r#>>'{}'),3000));
    if p_r#>>'{}' ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}' then raise exception 'REDE_CONTATO'; end if;
  elsif jsonb_typeof(p_r) <> 'array' then raise exception 'REDE_RESPONDA';
  elsif x->>'t' = 'u' then
    if jsonb_array_length(p_r) <> 1 or p_r->>0 !~ '^[0-7]$' or (p_r->>0)::int >= jsonb_array_length(x->'o') then raise exception 'REDE_RESPONDA'; end if;
  elsif jsonb_array_length(p_r) > 4 or exists (select 1 from jsonb_array_elements(p_r) a where jsonb_typeof(a) <> 'string' or a#>>'{}' !~ ('^'||t.cand_user||'/'||t.id||'/[A-Za-z0-9.-]{3,80}$')) then raise exception 'REDE_RESPONDA';
  end if;
  update public.odo_rede_testes set resp = resp || jsonb_build_object(p_i::text, p_r), mexeu_em = now() where id = p_id;
end $$;

create or replace function public.odo_teste_entrega(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.odo_rede_testes t set status = 'entregue', fim_em = least(now(), public.odo_teste_fim(t)) where t.id = p_id and t.cand_user = auth.uid() and t.status = 'fazendo' and t.resp <> '{}'::jsonb;
  return found;
end $$;
create or replace function public.odo_teste_nao(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  update public.odo_rede_testes set status = 'recusado', fim_em = now() where id = p_id and cand_user = auth.uid() and status in ('enviado','fazendo');
  return found;
end $$;
create or replace function public.odo_teste_nota(p_id uuid, p_notas jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.odo_rede_testes;
begin
  select * into t from public.odo_rede_testes where id = p_id and empresa_user = auth.uid() for update;
  if t.id is null or not (t.status = 'entregue' or (t.status = 'fazendo' and now() >= public.odo_teste_fim(t))) then raise exception 'TESTE_NAO_ACHEI'; end if;
  if jsonb_typeof(p_notas) <> 'object' or exists (select 1 from jsonb_each_text(p_notas) e where e.key !~ '^[0-9]$' or t.q->(e.key::int) is null or t.q->(e.key::int)->>'t' = 'u' or e.value is null or e.value not in ('0','0.5','1')) then raise exception 'TESTE_DADOS'; end if;
  update public.odo_rede_testes set notas = p_notas where id = p_id;
  return public.odo_teste_conta(t.q, t.resp, p_notas);
end $$;

-- fotos e vídeos do teste
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('odonto-teste', 'odonto-teste', false, 52428800, array['image/jpeg','video/mp4','video/quicktime','video/webm','video/3gpp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function public.odo_teste_arq(n text, p_acao text) returns boolean language sql stable security definer set search_path to '' as $$
  select auth.uid() is not null and public.odo_nao_provisoria() and exists (select 1 from public.odo_rede_testes t where t.id::text = split_part(n,'/',2) and t.cand_user::text = split_part(n,'/',1) and case
    when t.cand_user = auth.uid() then p_acao = 'ver' or (t.status = 'fazendo' and now() < public.odo_teste_fim(t) + interval '20 seconds' and (p_acao = 'apagar' or (select count(*) from storage.objects o where o.bucket_id = 'odonto-teste' and o.name like t.cand_user||'/'||t.id||'/%') < 20))
    when t.empresa_user = auth.uid() then p_acao = 'ver' and (t.status = 'entregue' or (t.status = 'fazendo' and now() >= public.odo_teste_fim(t))) and exists (select 1 from jsonb_each(t.resp) e where jsonb_typeof(e.value) = 'array' and e.value ? n)
    else false end) $$;
drop policy if exists odonto_teste_ler on storage.objects;
create policy odonto_teste_ler on storage.objects for select to authenticated using (bucket_id = 'odonto-teste' and public.odo_teste_arq(name,'ver'));
drop policy if exists odonto_teste_gravar on storage.objects;
create policy odonto_teste_gravar on storage.objects for insert to authenticated with check (bucket_id = 'odonto-teste' and public.odo_teste_arq(name,'gravar'));
drop policy if exists odonto_teste_apagar on storage.objects;
create policy odonto_teste_apagar on storage.objects for delete to authenticated using (bucket_id = 'odonto-teste' and public.odo_teste_arq(name,'apagar'));

-- a lista de contatos passa a trazer o resumo do teste
do $do$
declare d text; de text := '''quest'', case when not c.eu_enviei then c.quest end,'; para text := '''quest'', case when not c.eu_enviei then c.quest end, ''teste'', case when c.tipo = ''vaga'' then public.odo_teste_resumo(c.id, c.eu_enviei) end,';
begin
  d := pg_get_functiondef('public.odo_rede_meus_contatos()'::regprocedure);
  if position(para in d) = 0 then
    if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_rede_meus_contatos está diferente do esperado. Nada foi mudado.'; end if;
    execute replace(d, de, para);
  end if;
end $do$;

-- robôs de teste também fazem a prova (sem foto), alguns minutos depois de receber
create or replace function public.odo_robos_testes() returns int language plpgsql security definer set search_path to '' as $$
declare t public.odo_rede_testes; x jsonb; i int; feito int := 0;
begin
  for t in select s.* from public.odo_rede_testes s where public.odo_robo(s.cand_user) and s.status in ('enviado','fazendo') and now() < public.odo_teste_fim(s) and s.criado_em < now() - interval '2 minutes' order by random() limit 5 loop
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', t.cand_user, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', t.cand_user::text, true);
      if t.status = 'enviado' and random() < .1 then perform public.odo_teste_nao(t.id); continue; end if;
      perform public.odo_teste_comeca(t.id);
      for x, i in select e, (n - 1)::int from jsonb_array_elements(t.q) with ordinality z(e,n) loop
        if x->>'t' = 'x' then perform public.odo_teste_responde(t.id, i, to_jsonb(public.odo_robo_um(array['Confiro a foto e o escaneamento, combino o prazo e só depois começo. No fim, reviso contato e cor.','Separo o caso, vejo o que falta e aviso antes de atrasar. Faço uma prova antes de terminar.','Começo pelo planejamento, mostro para aprovar e então finalizo.'])));
        elsif x->>'t' = 'u' then perform public.odo_teste_responde(t.id, i, jsonb_build_array(case when random() < .7 then x->'c'->0 else to_jsonb(floor(random() * jsonb_array_length(x->'o'))::int) end)); end if;
      end loop;
      perform public.odo_teste_entrega(t.id); feito := feito + 1;
    exception when others then null; end;
  end loop;
  perform set_config('request.jwt.claims','',true), set_config('request.jwt.claim.sub','',true);
  return feito;
end $$;
do $do$
declare d text; de text := 'if h between 1 and 5 then p_n := greatest(1, p_n / 5); end if;'; para text := 'perform public.odo_robos_testes(); if h between 1 and 5 then p_n := greatest(1, p_n / 5); end if;';
begin
  if to_regprocedure('public.odo_robos_anda(int)') is null then return; end if;
  d := pg_get_functiondef('public.odo_robos_anda(int)'::regprocedure);
  if position(para in d) > 0 then return; end if;
  if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_robos_anda está diferente do esperado. Nada foi mudado.'; end if;
  execute replace(d, de, para);
end $do$;

revoke all on function public.odo_teste_limpa(jsonb), public.odo_teste_fim(public.odo_rede_testes), public.odo_teste_18h(date,int), public.odo_teste_conta(jsonb,jsonb,jsonb), public.odo_teste_resumo(uuid,boolean), public.odo_robos_testes() from public, anon, authenticated;
revoke all on function public.odo_teste_envia(uuid[],jsonb,text,int,int), public.odo_teste_prazo(uuid[],int), public.odo_teste_abre(uuid), public.odo_teste_comeca(uuid), public.odo_teste_responde(uuid,int,jsonb), public.odo_teste_entrega(uuid), public.odo_teste_nao(uuid), public.odo_teste_nota(uuid,jsonb), public.odo_teste_arq(text,text) from public, anon;
grant execute on function public.odo_teste_envia(uuid[],jsonb,text,int,int), public.odo_teste_prazo(uuid[],int), public.odo_teste_abre(uuid), public.odo_teste_comeca(uuid), public.odo_teste_responde(uuid,int,jsonb), public.odo_teste_entrega(uuid), public.odo_teste_nao(uuid), public.odo_teste_nota(uuid,jsonb), public.odo_teste_arq(text,text) to authenticated;
commit;
select 'ok: 119 pronta' as resultado;
