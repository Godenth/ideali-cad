-- 124 · As empresas passam a ver as OUTRAS profissões de quem marcou mais de uma no cadastro (ex.: dentista que também é gerente). Produto Ideali, para todos.
--   · vem do cadastro (odo_perfis.cadastro: outras e ents); só o nome da profissão e o cargo, nada pessoal;
--   · quem está invisível continua invisível; as regras do que aparece não mudam.
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez.
begin;
create or replace function public.odo_perfil_outras(p_cad jsonb, p_prof text) returns jsonb language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('p', o.v, 'c', nullif(left(btrim(coalesce(p_cad->'ents'->o.v->>'cargo','')),80),''))) order by o.k), '[]'::jsonb)
    from (select x.v, min(x.k) k from jsonb_array_elements_text(case when jsonb_typeof(p_cad->'outras')='array' then p_cad->'outras' else '[]'::jsonb end) with ordinality x(v,k)
           where x.v in ('Dentista','Protético','ASB / TSB','Corporativo','Indústria e comércio','Estudante') and x.v is distinct from p_prof group by x.v) o $$;

do $do$
declare d text; de text := 'jsonb_build_object(''prof'', p.prof,'; para text := de || ' ''outras'', public.odo_perfil_outras(p.cadastro, p.prof),';
begin
  d := pg_get_functiondef('public.odo_rede_ficha(uuid)'::regprocedure);
  if position(para in d) = 0 then
    if (length(d) - length(replace(d, de, ''))) / length(de) <> 1 then raise exception 'A função odo_rede_ficha está diferente do esperado. Nada foi mudado.'; end if;
    execute replace(d, de, para);
  end if;
end $do$;

-- a lista de profissionais ganha uma coluna: precisa ser recriada
drop function if exists public.odo_rede_profs(text, text);
create function public.odo_rede_profs(f_uf text default null, f_cidade text default null)
 returns table(id text, nome text, prof text, cargo text, idade smallint, sexo text, uf text, cidade text, formacao text, resumo text, softs jsonb, pos jsonb, cursos jsonb, exp jsonb, tem_foto boolean, funcao text, outras jsonb)
 language sql stable security definer set search_path to 'public' as $$
  select * from (
  select
    'P'||lpad((abs(hashtext(p.user_id::text)) % 10000)::text,4,'0'),
    case when (p.vis->>'nome')::boolean then p.nome else null end,
    p.prof, p.cargo,
    case when (p.vis->>'idade')::boolean then p.idade else null end,
    case when (p.vis->>'sexo')::boolean then p.sexo else null end,
    p.uf,
    case when (p.vis->>'cidade')::boolean then p.cidade else null end,
    p.formacao, p.resumo, p.softs, p.pos,
    case when (p.vis->>'cursos')::boolean then p.cursos else '[]'::jsonb end,
    case when (p.vis->>'empresas')::boolean then p.exp
         else coalesce((select jsonb_agg(e - 'empresa') from jsonb_array_elements(p.exp) e),'[]'::jsonb) end,
    ((p.vis->>'foto')::boolean and p.foto is not null),
    case when (p.prof = 'Protético' or coalesce(p.cadastro->'outras','[]'::jsonb) ? 'Protético')
          and p.cadastro->>'digital' in ('nao','so','mais')
         then p.cadastro->>'digital' else null end,
    public.odo_perfil_outras(p.cadastro, p.prof)
  from public.odo_perfis p
  where p.aberto and public.odo_par(p.user_id) and auth.uid() is not null
    and (f_uf is null or p.uf = f_uf)
    and (f_cidade is null or ((p.vis->>'cidade')::boolean and lower(p.cidade) = lower(f_cidade)))
  order by public.odo_robo(p.user_id), p.atualizado_em desc
  limit 1000
  ) _g where public.odo_nao_provisoria();
$$;
revoke all on function public.odo_perfil_outras(jsonb,text) from public, anon, authenticated;
revoke all on function public.odo_rede_profs(text,text) from public, anon;
grant execute on function public.odo_rede_profs(text,text) to authenticated;
commit;
select 'ok: 124 pronta' as resultado;
