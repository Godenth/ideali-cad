-- 112 · Rede do Odonto de verdade: vagas para todas as contas, "Tenho interesse" e "Pedir contato".
-- Produto Ideali, para todos. Não mexe em pedidos, clientes nem pagamentos.
--   · nome e WhatsApp só saem do servidor DEPOIS do aceite;
--   · vaga confidencial nunca entrega o nome (nem o código) da empresa antes do aceite;
--   · a tabela não é lida nem gravada direto: só pelas funções abaixo.
-- Para desfazer: drop das funções odo_rede_vagas, odo_rede_pede, odo_rede_meus_contatos, odo_rede_responde, odo_rede_desfaz, odo_rede_visto e odo_rede_ficha, drop da tabela, default de aberto de volta para true e rodar a 089 de novo.

create table if not exists public.odo_rede_contatos (
  id            uuid primary key default gen_random_uuid(),
  tipo          text not null check (tipo in ('vaga','prof','empresa')),
  de_user       uuid not null references auth.users(id) on delete cascade,
  para_user     uuid not null references auth.users(id) on delete cascade,
  de_empresa    uuid references public.odo_empresas(id) on delete set null,
  para_empresa  uuid references public.odo_empresas(id) on delete cascade,
  vaga_id       text not null default '',
  vaga_cargo    text,
  vaga_conf     boolean not null default false,
  status        text not null default 'enviado' check (status in ('enviado','aceito','recusado','cancelado')),
  criado_em     timestamptz not null default now(),
  respondido_em timestamptz,
  visto_de_em   timestamptz,
  check (de_user <> para_user)
);
create unique index if not exists odo_rede_contatos_um on public.odo_rede_contatos (tipo, de_user, para_user, vaga_id) where status <> 'cancelado';
create index if not exists odo_rede_contatos_para on public.odo_rede_contatos (para_user, criado_em desc);
create index if not exists odo_rede_contatos_de on public.odo_rede_contatos (de_user, criado_em desc);
alter table public.odo_rede_contatos enable row level security;
revoke all on public.odo_rede_contatos from public, anon, authenticated;

-- conta nova começa invisível, como o cadastro promete (quem já tem conta não muda)
alter table public.odo_perfis alter column aberto set default false;

-- vagas de todas as empresas, menos a da própria conta
create or replace function public.odo_rede_vagas()
returns table(id text, cargo text, area text, det text, lugar text, quando text, conf boolean, tipo text, empresa text, empresa_id text)
language sql stable security definer set search_path to '' as $$
  select 'VG'||md5(e.id::text||':'||coalesce(v->>'id','')), left(v->>'cargo',120), v->>'area', left(v->>'det',4000),
         coalesce(nullif(v->>'lugar',''), concat_ws(' / ', e.cidade, e.uf)), v->>'quando', c.conf, e.tipo,
         case when not c.conf then e.nome end,
         case when not c.conf then 'E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0') end
    from public.odo_empresas e
    cross join lateral jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v
    cross join lateral (select coalesce(v->>'conf','') = 'true' as conf) c
   where auth.uid() is not null and public.odo_nao_provisoria()
     and e.user_id <> public.odo_conta() and coalesce(v->>'id','') <> '' and coalesce(v->>'cargo','') <> ''
   order by v->>'quando' desc nulls last
   limit 500
$$;

-- currículo sem nome, foto nem telefone (uso interno das funções abaixo)
create or replace function public.odo_rede_ficha(p_user uuid)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('prof', p.prof, 'cargo', p.cargo, 'uf', p.uf,
      'cidade', case when (p.vis->>'cidade')::boolean then p.cidade end,
      'formacao', p.formacao, 'resumo', p.resumo, 'softs', p.softs,
      'cursos', case when (p.vis->>'cursos')::boolean then p.cursos else '[]'::jsonb end,
      'exp', case when (p.vis->>'empresas')::boolean then p.exp
             else coalesce((select jsonb_agg(x - 'empresa') from jsonb_array_elements(case when jsonb_typeof(p.exp)='array' then p.exp else '[]'::jsonb end) x),'[]'::jsonb) end)
    from public.odo_perfis p where p.user_id = p_user
$$;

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

-- tudo que enviei e recebi, já com o que posso ver em cada situação
create or replace function public.odo_rede_meus_contatos()
returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'lado', case when c.eu_enviei then 'enviado' else 'recebido' end, 'tipo', c.tipo, 'status', c.status,
      'criado_em', c.criado_em, 'respondido_em', c.respondido_em, 'cargo', c.vaga_cargo, 'conf', c.vaga_conf,
      'novo', case when c.eu_enviei then c.status in ('aceito','recusado') and c.visto_de_em is null else c.status = 'enviado' end,
      'alvo', case when not c.eu_enviei then null when c.tipo = 'vaga' then c.vaga_id
                   when c.tipo = 'prof' then 'P'||lpad((abs(hashtext(c.para_user::text)) % 10000)::text,4,'0')
                   else 'E'||lpad((abs(hashtext(c.para_empresa::text)) % 100000)::text,5,'0') end,
      'empresa', case when oe.id is not null and not (c.eu_enviei and c.vaga_conf and c.status <> 'aceito') then
          jsonb_build_object('id', 'E'||lpad((abs(hashtext(oe.id::text)) % 100000)::text,5,'0'), 'nome', oe.nome, 'tipo', oe.tipo, 'cidade', oe.cidade, 'uf', oe.uf) end,
      'ficha', case when oe.id is null then public.odo_rede_ficha(c.outro) end,
      'contato', case when c.status = 'aceito' then jsonb_build_object('nome', p.nome,
          'whats', coalesce(nullif(oe.perfil->>'whats',''), p.whats)) end
    ) order by c.criado_em desc)
    from (select k.*, k.de_user = auth.uid() as eu_enviei,
                 case when k.de_user = auth.uid() then k.para_user else k.de_user end as outro,
                 case when k.de_user = auth.uid() then k.para_empresa else k.de_empresa end as outra_emp
            from public.odo_rede_contatos k
           where (k.de_user = auth.uid() or k.para_user = auth.uid()) and k.status <> 'cancelado'
           order by k.criado_em desc limit 200) c
    left join public.odo_empresas oe on oe.id = c.outra_emp
    left join public.odo_perfis p on p.user_id = c.outro), '[]'::jsonb) end
$$;

create or replace function public.odo_rede_responde(p_id uuid, p_ok boolean)
returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null or not public.odo_nao_provisoria() or p_ok is null then return false; end if;
  update public.odo_rede_contatos set status = case when p_ok then 'aceito' else 'recusado' end, respondido_em = now()
   where id = p_id and para_user = auth.uid() and status = 'enviado';
  return found;
end $$;

create or replace function public.odo_rede_desfaz(p_id uuid)
returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then return false; end if;
  update public.odo_rede_contatos set status = 'cancelado', respondido_em = now()
   where id = p_id and de_user = auth.uid() and status = 'enviado';
  return found;
end $$;

create or replace function public.odo_rede_visto()
returns void language sql security definer set search_path to '' as $$
  update public.odo_rede_contatos set visto_de_em = now()
   where de_user = auth.uid() and status in ('aceito','recusado') and visto_de_em is null
$$;

-- igual à 089, mas a vaga confidencial só aparece para a própria empresa
create or replace function public.odo_empresa_perfil(p_id text)
returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null or not public.odo_nao_provisoria() then null else (
    select jsonb_build_object(
      'id', 'E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0'),
      'nome', e.nome, 'tipo', e.tipo, 'cidade', e.cidade, 'uf', e.uf, 'eu', e.user_id = public.odo_conta(),
      'sobre', e.perfil->'sobre', 'esp', e.perfil->'esp', 'softs', e.perfil->'softs', 'maqs', e.perfil->'maqs',
      'prazos', e.perfil->'prazos', 'entrega', e.perfil->'entrega', 'horario', e.perfil->'horario',
      'logo', e.perfil->'logo', 'capa', e.perfil->'capa', 'fotos', e.perfil->'fotos',
      'whats', case when coalesce((e.perfil->>'whats_ab')::boolean,false) then e.perfil->'whats' end,
      'insta', case when coalesce((e.perfil->>'insta_ab')::boolean,false) then e.perfil->'insta' end,
      'tem_whats', coalesce(e.perfil->>'whats','') <> '', 'tem_insta', coalesce(e.perfil->>'insta','') <> '',
      'vagas', (select coalesce(jsonb_agg(jsonb_build_object('cargo',v->>'cargo','area',v->>'area','det',v->>'det','quando',v->>'quando')),'[]'::jsonb)
                  from jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v
                 where e.user_id = public.odo_conta() or coalesce(v->>'conf','') <> 'true'))
    from public.odo_empresas e
    where (p_id = 'eu' and e.user_id = public.odo_conta())
       or (p_id <> 'eu' and 'E'||lpad((abs(hashtext(e.id::text)) % 100000)::text,5,'0') = p_id)
    limit 1) end
$$;

revoke all on function public.odo_rede_ficha(uuid) from public, anon, authenticated;
revoke all on function public.odo_rede_vagas(), public.odo_rede_pede(text,text), public.odo_rede_meus_contatos(), public.odo_rede_responde(uuid,boolean), public.odo_rede_desfaz(uuid), public.odo_rede_visto() from public, anon;
grant execute on function public.odo_rede_vagas(), public.odo_rede_pede(text,text), public.odo_rede_meus_contatos(), public.odo_rede_responde(uuid,boolean), public.odo_rede_desfaz(uuid), public.odo_rede_visto() to authenticated;

select 'ok: 112 pronta' as resultado;
