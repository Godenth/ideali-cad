-- 118 · Questionário da vaga, com porcentagem de compatibilidade. Produto Ideali, para todos.
--   · as perguntas ficam dentro da própria vaga (odo_empresas.dados->vagas->q); a resposta esperada e o peso NUNCA vão para o candidato;
--   · a conta é feita aqui no servidor e guardada com a candidatura: mudar o questionário depois não muda quem já respondeu;
--   · o sistema não recusa ninguém sozinho. Pergunta que discrimina (gravidez, filhos, idade, religião...) é ignorada.
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez.
-- Para desfazer: rodar de novo a odo_rede_meus_contatos da 112 e a odo_robos_anda da 115, drop das funções odo_quest_*, odo_rede_questoes, odo_rede_candidata e odo_robo_candidata, e drop da coluna quest.
begin;
alter table public.odo_rede_contatos add column if not exists quest jsonb; -- {"pct":80,"falta":false,"q":[{"t","p","o","c","w","ob","r","s"}]}

create or replace function public.odo_quest_barra(p text) returns boolean language sql immutable set search_path to '' as $$
  select lower(coalesce(p,'')) ~ 'gr[aá]vid|gestante|\mfilh[oa]s?\M|\midade\M|quantos anos (voc[eê]|vc) tem|data de nascimento|religi|\migreja\M|estado civil|\mcasad[oa]\M|\msolteir[oa]\M|orienta[cç][aã]o sexual|\mra[cç]a\M|cor da pele|partido pol[ií]tico|sindicat|\mhiv\M|antecedentes criminais|nome sujo|\mserasa\M|\mspc\M' $$;

-- só o que está completo e certo: até 10 perguntas, até 8 opções
create or replace function public.odo_quest_limpa(q jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('t',b.t,'p',b.p,'o',b.o,'c',b.c,'w',b.w,'ob',b.ob) order by b.n), '[]'::jsonb) from (
    select a.*, case when a.t = 'x' then '[]'::jsonb else coalesce((select jsonb_agg(distinct (c.v#>>'{}')::int) from jsonb_array_elements(case when jsonb_typeof(a.x->'c')='array' then a.x->'c' else '[]'::jsonb end) c(v)
             where c.v#>>'{}' ~ '^[0-7]$' and (c.v#>>'{}')::int < jsonb_array_length(a.o)), '[]'::jsonb) end c
      from (select i.n, i.x, i.x->>'t' t, left(btrim(coalesce(i.x->>'p','')),160) p, case when i.x->>'w' in ('1','2','3') then (i.x->>'w')::int else 2 end w, i.x->>'t' <> 'x' and coalesce(i.x->>'ob','') = 'true' ob,
                   case when i.x->>'t' = 'x' then '[]'::jsonb else coalesce((select jsonb_agg(left(btrim(o.v),80) order by o.k) from jsonb_array_elements_text(case when jsonb_typeof(i.x->'o')='array' then i.x->'o' else '[]'::jsonb end) with ordinality o(v,k) where o.k <= 8), '[]'::jsonb) end o
              from jsonb_array_elements(case when jsonb_typeof(q)='array' then q else '[]'::jsonb end) with ordinality i(x,n) where i.n <= 10 and jsonb_typeof(i.x) = 'object') a) b
   where b.p <> '' and (b.t = 'x' or (b.t in ('u','m') and jsonb_array_length(b.o) >= 2 and jsonb_array_length(b.c) >= 1)) and not public.odo_quest_barra(b.p||' '||(b.o)::text) $$;

-- questionário de uma vaga que esta conta pode ver
create or replace function public.odo_quest_da(p_vaga text) returns jsonb language sql stable security definer set search_path to '' as $$
  select public.odo_quest_limpa(v->'q') from public.odo_empresas e cross join lateral jsonb_array_elements(case when jsonb_typeof(e.dados->'vagas')='array' then e.dados->'vagas' else '[]'::jsonb end) v
   where auth.uid() is not null and public.odo_nao_provisoria() and public.odo_par(e.user_id) and e.user_id <> public.odo_conta()
     and coalesce(v->>'id','') <> '' and 'VG'||md5(e.id::text||':'||(v->>'id')) = p_vaga limit 1 $$;
create or replace function public.odo_quest_publica(q jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select case when jsonb_array_length(q) > 0 then (select jsonb_agg(jsonb_build_object('t',x->'t','p',x->'p','o',x->'o') order by n) from jsonb_array_elements(q) with ordinality i(x,n)) end $$;

-- o candidato recebe só pergunta e opções. "v" muda quando a empresa muda as perguntas
create or replace function public.odo_rede_questoes(p_vaga text) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when p.q is not null then jsonb_build_object('v', md5(p.q::text), 'q', p.q) end from (select public.odo_quest_publica(public.odo_quest_da(p_vaga)) q) p $$;

-- envia o interesse já com as respostas, tudo junto
create or replace function public.odo_rede_candidata(p_vaga text, p_v text, p_resp jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare q jsonb := public.odo_quest_da(p_vaga); x jsonb; r jsonb; k int; i int; n int; ac int; s numeric; som numeric := 0; tot numeric := 0; fal boolean := false; saida jsonb := '[]'; novo uuid;
begin
  novo := public.odo_rede_pede('vaga', p_vaga); -- mesmas regras: limite por dia, sem repetir, sem a própria empresa
  if q is null or jsonb_array_length(q) = 0 then return novo; end if;
  if p_v is distinct from md5(public.odo_quest_publica(q)::text) then raise exception 'REDE_MUDOU'; end if;
  n := jsonb_array_length(q);
  if p_resp is null or jsonb_typeof(p_resp) <> 'array' or jsonb_array_length(p_resp) <> n then raise exception 'REDE_RESPONDA'; end if;
  for i in 0..n-1 loop
    x := q->i; r := p_resp->i; s := null;
    if x->>'t' = 'x' then
      if jsonb_typeof(r) <> 'string' or btrim(r#>>'{}') = '' then raise exception 'REDE_RESPONDA'; end if;
      r := to_jsonb(left(btrim(r#>>'{}'),600));
      if r#>>'{}' ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}' then raise exception 'REDE_CONTATO'; end if;
    else
      if jsonb_typeof(r) <> 'array' or exists (select 1 from jsonb_array_elements(r) z where z#>>'{}' !~ '^[0-7]$' or (z#>>'{}')::int >= jsonb_array_length(x->'o')) then raise exception 'REDE_RESPONDA'; end if;
      select coalesce(jsonb_agg(distinct z), '[]'::jsonb) into r from jsonb_array_elements(r) z;
      k := jsonb_array_length(r); if x->>'t' = 'u' and k <> 1 then raise exception 'REDE_RESPONDA'; end if;
      select count(*) into ac from jsonb_array_elements(r) z where x->'c' @> jsonb_build_array(z);
      s := case when x->>'t' = 'u' then ac else ac::numeric / jsonb_array_length(x->'c') end;
      som := som + s * (x->>'w')::int; tot := tot + (x->>'w')::int; if (x->>'ob')::boolean and s < 1 then fal := true; end if;
    end if;
    saida := saida || jsonb_build_array(x || jsonb_build_object('r', r, 's', round(s,2)));
  end loop;
  update public.odo_rede_contatos set quest = jsonb_build_object('pct', case when tot > 0 then round(100 * som / tot) end, 'falta', fal, 'q', saida) where id = novo;
  return novo;
end $$;

-- quem anunciou recebe as respostas e o número certo da vaga (antes só vinha o cargo)
do $do$
declare d text; de text := '''cargo'', c.vaga_cargo,'; para text := '''cargo'', c.vaga_cargo, ''quest'', case when not c.eu_enviei then c.quest end, ''vid'', case when not c.eu_enviei and c.tipo = ''vaga'' then (select v->>''id'' from public.odo_empresas ev cross join lateral jsonb_array_elements(case when jsonb_typeof(ev.dados->''vagas'')=''array'' then ev.dados->''vagas'' else ''[]''::jsonb end) v where ev.id = c.para_empresa and ''VG''||md5(ev.id::text||'':''||coalesce(v->>''id'','''')) = c.vaga_id limit 1) end,';
begin
  d := pg_get_functiondef('public.odo_rede_meus_contatos()'::regprocedure);
  if position(para in d) = 0 then
    if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_rede_meus_contatos está diferente do esperado. Nada foi mudado.'; end if;
    execute replace(d, de, para);
  end if;
end $do$;

-- robôs de teste (114 e 115): também respondem, com acertos e erros sorteados, para a master ver funcionando
create or replace function public.odo_robo_candidata(p_vaga text) returns void language plpgsql security definer set search_path to '' as $$
declare q jsonb := public.odo_quest_da(p_vaga); x jsonb; r jsonb; saida jsonb := '[]'; bom float := .35 + random() * .65;
begin
  if q is null or jsonb_array_length(q) = 0 then perform public.odo_rede_pede('vaga', p_vaga); return; end if;
  for x in select e from jsonb_array_elements(q) with ordinality z(e,n) order by n loop
    if x->>'t' = 'x' then r := to_jsonb('Conferi cada etapa com calma, combinei o prazo e entreguei o trabalho certo.'::text);
    elsif x->>'t' = 'u' then
      if random() < bom then select c into r from jsonb_array_elements(x->'c') c order by random() limit 1; else r := to_jsonb(floor(random() * jsonb_array_length(x->'o'))::int); end if; r := jsonb_build_array(r);
    else select coalesce(jsonb_agg(o), '[]'::jsonb) into r from generate_series(0, jsonb_array_length(x->'o') - 1) o where random() < case when x->'c' @> to_jsonb(o) then bom else .2 end; end if;
    saida := saida || jsonb_build_array(r);
  end loop;
  perform public.odo_rede_candidata(p_vaga, md5(public.odo_quest_publica(q)::text), saida);
end $$;
do $do$
declare d text; de text := 'perform public.odo_rede_pede(''vaga'', x.vg);'; para text := 'perform public.odo_robo_candidata(x.vg);';
begin
  if to_regprocedure('public.odo_robos_anda(int)') is null then return; end if;
  d := pg_get_functiondef('public.odo_robos_anda(int)'::regprocedure);
  if position(para in d) > 0 then return; end if;
  if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_robos_anda está diferente do esperado. Nada foi mudado.'; end if;
  execute replace(d, de, para);
end $do$;

revoke all on function public.odo_quest_barra(text), public.odo_quest_limpa(jsonb), public.odo_quest_da(text), public.odo_quest_publica(jsonb), public.odo_robo_candidata(text) from public, anon, authenticated;
revoke all on function public.odo_rede_questoes(text), public.odo_rede_candidata(text,text,jsonb) from public, anon;
grant execute on function public.odo_rede_questoes(text), public.odo_rede_candidata(text,text,jsonb) to authenticated;
commit;
select 'ok: 118 pronta' as resultado;
