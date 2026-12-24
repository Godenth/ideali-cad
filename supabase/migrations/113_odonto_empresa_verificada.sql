-- 113 · Selo de empresa verificada (Odonto). Produto Ideali, para todos; só a conta master confere.
--   · os dados (CNPJ, CRO, responsável) ficam numa tabela fechada: só a própria empresa e a master leem, por função;
--   · a empresa não consegue se aprovar sozinha; quem muda o NOME depois de aprovada perde o selo até nova conferência;
--   · empresa sem selo publica vaga, mas não chama profissional (odo_rede_pede).
-- Para desfazer: rodar de novo a função odo_rede_pede da 112 e depois drop das funções odo_verif_*, odo_rede_selos, odo_emp_selo, odo_cnpj_ok e da tabela.

create table if not exists public.odo_empresas_verif (
  empresa_id    uuid primary key references public.odo_empresas(id) on delete cascade,
  forma         text check (forma in ('cnpj','cro')),
  cnpj          text,
  razao         text,
  responsavel   text,
  cro           text,
  cro_uf        text,
  status        text not null default 'aguardando' check (status in ('aguardando','falta','recusada','aprovada')),
  motivo        text,
  nome_ok       text,
  pedido_em     timestamptz,
  mudou_em      timestamptz not null default now(),
  decidido_em   timestamptz,
  decidido_por  uuid,
  visto_em      timestamptz
);
create index if not exists odo_empresas_verif_cnpj on public.odo_empresas_verif (cnpj);
create index if not exists odo_empresas_verif_cro on public.odo_empresas_verif (cro_uf, cro);
alter table public.odo_empresas_verif enable row level security;
revoke all on public.odo_empresas_verif from public, anon, authenticated;

-- dígitos do CNPJ, no formato antigo (só números) e no novo (com letras, desde 07/2026)
create or replace function public.odo_cnpj_ok(p text) returns boolean language plpgsql immutable set search_path to '' as $$
declare s int; r int; k int; i int; w int;
begin
  if p is null or p !~ '^[0-9A-Z]{12}[0-9]{2}$' or p ~ '^(.)\1+$' then return false; end if;
  for k in 12..13 loop
    s := 0; w := 2;
    for i in reverse k..1 loop
      s := s + (ascii(substr(p,i,1)) - 48) * w; w := case when w = 9 then 2 else w + 1 end;
    end loop;
    r := s % 11; r := case when r < 2 then 0 else 11 - r end;
    if substr(p,k+1,1) <> r::text then return false; end if;
  end loop;
  return true;
end $$;

create or replace function public.odo_emp_selo(p_emp uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.odo_empresas_verif v join public.odo_empresas e on e.id = v.empresa_id
                  where v.empresa_id = p_emp and v.status = 'aprovada' and lower(btrim(e.nome)) = lower(btrim(v.nome_ok)))
$$;

-- a minha empresa: o dono vê os dados; funcionário só sabe se tem selo
create or replace function public.odo_verif_minha() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then null else (
    select case when e.user_id <> auth.uid() then jsonb_build_object('status', case when public.odo_emp_selo(e.id) then 'aprovada' else 'sem' end)
      else jsonb_build_object('status', case when v.status = 'aprovada' and not public.odo_emp_selo(e.id) then 'nome' else coalesce(v.status,'sem') end,
        'forma', v.forma, 'cnpj', v.cnpj, 'razao', v.razao, 'responsavel', v.responsavel, 'cro', v.cro, 'cro_uf', v.cro_uf,
        'motivo', case when v.status in ('falta','recusada') then v.motivo end, 'pedido_em', v.pedido_em,
        'novo', v.decidido_em is not null and v.visto_em is null and v.status <> 'aguardando') end
      from public.odo_empresas e left join public.odo_empresas_verif v on v.empresa_id = e.id
     where e.user_id = public.odo_conta() limit 1) end
$$;

create or replace function public.odo_verif_pede(p_forma text, p_cnpj text, p_razao text, p_resp text, p_cro text, p_uf text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare eid uuid; tp text; cn text := nullif(regexp_replace(upper(coalesce(p_cnpj,'')),'[^0-9A-Z]','','g'),''); cr text := nullif(regexp_replace(coalesce(p_cro,''),'\D','','g'),'');
  rz text := nullif(left(btrim(coalesce(p_razao,'')),160),''); rp text := nullif(left(btrim(coalesce(p_resp,'')),120),''); u text := upper(btrim(coalesce(p_uf,'')));
begin
  if auth.uid() is null or not public.odo_nao_provisoria() then raise exception 'VERIF_ENTRAR'; end if;
  select id, tipo into eid, tp from public.odo_empresas where user_id = auth.uid() limit 1;
  if eid is null then raise exception 'VERIF_SEM_EMPRESA'; end if;
  if p_forma is null or p_forma not in ('cnpj','cro') then raise exception 'VERIF_FORMA'; end if;
  if rp is null or length(rp) < 5 then raise exception 'VERIF_RESP'; end if;
  if p_forma = 'cnpj' then
    if not public.odo_cnpj_ok(cn) then raise exception 'VERIF_CNPJ'; end if;
    if rz is null or length(rz) < 3 then raise exception 'VERIF_RAZAO'; end if;
  else cn := null; rz := null; end if;
  -- comércio e escola com CNPJ não têm CRO; os outros precisam
  if (p_forma = 'cro' or tp in ('clinica','lab','centro') or cr is not null) and (cr is null or length(cr) not between 1 and 7
      or u not in ('AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO')) then raise exception 'VERIF_CRO'; end if;
  if cr is null then u := null; end if;
  insert into public.odo_empresas_verif as v (empresa_id, forma, cnpj, razao, responsavel, cro, cro_uf, status, pedido_em, mudou_em)
  values (eid, p_forma, cn, rz, rp, cr, u, 'aguardando', now(), clock_timestamp())
  on conflict (empresa_id) do update set forma = excluded.forma, cnpj = excluded.cnpj, razao = excluded.razao, responsavel = excluded.responsavel,
    cro = excluded.cro, cro_uf = excluded.cro_uf, status = 'aguardando', pedido_em = now(), mudou_em = clock_timestamp(), motivo = null, nome_ok = null, decidido_em = null, decidido_por = null, visto_em = null;
  return true;
end $$;

create or replace function public.odo_verif_visto() returns void language sql security definer set search_path to '' as $$
  update public.odo_empresas_verif v set visto_em = now() from public.odo_empresas e
   where e.id = v.empresa_id and e.user_id = auth.uid() and v.visto_em is null and v.decidido_em is not null
$$;

-- quem tem selo, só pelos códigos que a Rede já usa (vaga confidencial não revela a empresa)
create or replace function public.odo_rede_selos() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then null else jsonb_build_object(
    'emp', coalesce((select jsonb_agg('E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0')) from public.odo_empresas e where public.odo_emp_selo(e.id)),'[]'::jsonb),
    'vagas', coalesce((select jsonb_agg('VG'||md5(e.id::text||':'||(v->>'id'))) from public.odo_empresas e
        cross join lateral jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v
       where coalesce(v->>'id','') <> '' and public.odo_emp_selo(e.id)),'[]'::jsonb)) end
$$;

-- fila da conta master
create or replace function public.odo_verif_fila() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.admin_seguro() then raise exception 'Acesso restrito ao administrador' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'tipo', e.tipo, 'cidade', e.cidade, 'uf', e.uf, 'criada_em', e.criado_em,
      'dono', (select p.nome from public.odo_perfis p where p.user_id = e.user_id), 'vagas', case when jsonb_typeof(e.dados->'vagas')='array' then jsonb_array_length(e.dados->'vagas') else 0 end,
      'status', case when v.status = 'aprovada' and not public.odo_emp_selo(e.id) then 'nome' else coalesce(v.status,'sem') end, 'nome_ok', v.nome_ok,
      'forma', v.forma, 'cnpj', v.cnpj, 'razao', v.razao, 'responsavel', v.responsavel, 'cro', v.cro, 'cro_uf', v.cro_uf, 'motivo', v.motivo,
      'pedido_em', v.pedido_em, 'decidido_em', v.decidido_em, 'versao', coalesce(v.mudou_em::text,'')||'|'||e.nome,
      'igual_cnpj', (select string_agg(e2.nome, ', ') from public.odo_empresas_verif v2 join public.odo_empresas e2 on e2.id = v2.empresa_id where v2.empresa_id <> e.id and v2.cnpj = v.cnpj),
      'igual_cro', (select string_agg(e2.nome, ', ') from public.odo_empresas_verif v2 join public.odo_empresas e2 on e2.id = v2.empresa_id where v2.empresa_id <> e.id and v2.cro = v.cro and v2.cro_uf = v.cro_uf))
      order by coalesce(v.pedido_em, e.criado_em))
    from public.odo_empresas e left join public.odo_empresas_verif v on v.empresa_id = e.id), '[]'::jsonb);
end $$;

-- p_versao = 'versao' que a tela mostrou: se a empresa trocou os dados ou o nome nesse meio tempo, não aprova sem ver
create or replace function public.odo_verif_decide(p_empresa uuid, p_acao text, p_motivo text, p_versao text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare st text; antes text; mt text := nullif(left(btrim(coalesce(p_motivo,'')),300),''); ver text; ped timestamptz; dono uuid; nm text;
begin
  if not public.admin_seguro() then raise exception 'Acesso restrito ao administrador' using errcode = '42501'; end if;
  st := case p_acao when 'aprovar' then 'aprovada' when 'falta' then 'falta' when 'recusar' then 'recusada' end;
  if st is null then raise exception 'VERIF_ACAO'; end if;
  select user_id, nome into dono, nm from public.odo_empresas where id = p_empresa for update;
  if dono is null then raise exception 'VERIF_SEM_EMPRESA'; end if;
  select status, mudou_em::text, pedido_em into antes, ver, ped from public.odo_empresas_verif where empresa_id = p_empresa for update;
  if p_versao is distinct from coalesce(ver,'')||'|'||nm then raise exception 'VERIF_MUDOU'; end if;
  if mt is null and (st <> 'aprovada' or ped is null) then raise exception 'VERIF_MOTIVO'; end if;
  insert into public.odo_empresas_verif as v (empresa_id, status, motivo, nome_ok, mudou_em, decidido_em, decidido_por)
  values (p_empresa, st, mt, case when st = 'aprovada' then nm end, clock_timestamp(), now(), auth.uid())
  on conflict (empresa_id) do update set status = excluded.status, motivo = excluded.motivo, nome_ok = excluded.nome_ok, mudou_em = excluded.mudou_em, decidido_em = now(), decidido_por = auth.uid(), visto_em = null;
  insert into public.admin_log (admin_id, alvo_id, acao, antes, depois)
  values (auth.uid(), dono, 'empresa_verificacao', jsonb_build_object('empresa', p_empresa, 'status', coalesce(antes,'sem')), jsonb_build_object('empresa', p_empresa, 'status', st, 'motivo', mt));
  return true;
end $$;

-- igual à 112, só que chamar profissional agora exige o selo
create or replace function public.odo_rede_pede(p_tipo text, p_alvo text)
returns uuid language plpgsql security definer set search_path to '' as $$
declare eu uuid := auth.uid(); minha uuid; alvo_user uuid; alvo_emp uuid; n int; cg text; cf boolean := false; vg text := ''; novo uuid;
begin
  if eu is null or not public.odo_nao_provisoria() then raise exception 'REDE_ENTRAR'; end if;
  perform pg_advisory_xact_lock(hashtext('odo_rede_pede'||eu::text));
  if (select count(*) from public.odo_rede_contatos where de_user = eu and criado_em > now() - interval '1 day') >= 20 then raise exception 'REDE_LIMITE'; end if;
  select e.id into minha from public.odo_empresas e where e.user_id = eu limit 1;

  if p_tipo = 'vaga' then
    if not exists (select 1 from public.odo_perfis where user_id = eu) then raise exception 'REDE_SEM_PERFIL'; end if;
    select e.id, e.user_id, left(v->>'cargo',120), coalesce(v->>'conf','') = 'true' into alvo_emp, alvo_user, cg, cf
      from public.odo_empresas e
      cross join lateral jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v
     where coalesce(v->>'id','') <> '' and 'VG'||md5(e.id::text||':'||(v->>'id')) = p_alvo limit 1;
    vg := p_alvo; minha := null;
  elsif p_tipo = 'prof' then
    if minha is null then raise exception 'REDE_SEM_EMPRESA'; end if;
    if not public.odo_emp_selo(minha) then raise exception 'REDE_SEM_SELO'; end if;
    select count(*), (array_agg(p.user_id))[1] into n, alvo_user from public.odo_perfis p
     where p.aberto and 'P'||lpad((abs(hashtext(p.user_id::text)) % 10000)::text,4,'0') = p_alvo;
    if n > 1 then raise exception 'REDE_REPETIDO'; end if;
  elsif p_tipo = 'empresa' then
    if minha is null and not exists (select 1 from public.odo_perfis where user_id = eu) then raise exception 'REDE_SEM_PERFIL'; end if;
    select count(*), (array_agg(e.id))[1], (array_agg(e.user_id))[1] into n, alvo_emp, alvo_user from public.odo_empresas e
     where 'E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0') = p_alvo;
    if n > 1 then raise exception 'REDE_REPETIDO'; end if;
  else raise exception 'REDE_TIPO';
  end if;

  if alvo_user is null then raise exception 'REDE_NAO_ACHEI'; end if;
  if alvo_user = eu or (p_tipo <> 'prof' and alvo_user = public.odo_conta()) then raise exception 'REDE_PROPRIO'; end if;
  insert into public.odo_rede_contatos (tipo, de_user, para_user, de_empresa, para_empresa, vaga_id, vaga_cargo, vaga_conf)
  values (p_tipo, eu, alvo_user, minha, alvo_emp, vg, cg, cf)
  on conflict do nothing returning id into novo;
  if novo is null then raise exception 'REDE_JA_ENVIADO'; end if;
  return novo;
end $$;

revoke all on function public.odo_cnpj_ok(text), public.odo_emp_selo(uuid) from public, anon, authenticated;
revoke all on function public.odo_verif_minha(), public.odo_verif_pede(text,text,text,text,text,text), public.odo_verif_visto(), public.odo_rede_selos(), public.odo_verif_fila(), public.odo_verif_decide(uuid,text,text,text) from public, anon;
grant execute on function public.odo_verif_minha(), public.odo_verif_pede(text,text,text,text,text,text), public.odo_verif_visto(), public.odo_rede_selos(), public.odo_verif_fila(), public.odo_verif_decide(uuid,text,text,text) to authenticated;

select 'ok: 113 pronta' as resultado;
