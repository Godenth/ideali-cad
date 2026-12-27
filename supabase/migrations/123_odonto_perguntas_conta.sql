-- 123 · Perguntas por cargo: conta do questionário e resposta escrita (Ideali Odonto, para todos)
--   · pergunta de marcar várias ganha a chave "tp" (errada tira ponto). Desligada, a conta é a de antes: quem já respondeu não muda;
--   · a resposta escrita do questionário e do teste pode ter a palavra WhatsApp ou Instagram. Telefone, link, @ e "meu insta" continuam barrados;
--   · robôs: conversa velha entre robôs some depois de 3 dias (eram 15), para o banco não encher.
-- Não mexe em pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Rodar ANTES de publicar o site.
begin;
create or replace function public.odo_resp_contato(p text) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(p,'') ~* '@|wa\.me|\.com\M|\(\d{2}\)|\d{4,5}[ .-]?\d{4}|\m(meu|minha)\s+(insta(gram)?|whats(app)?|zap|facebook|telegram)\M' $$;
revoke all on function public.odo_resp_contato(text) from public, anon, authenticated;

do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.odo_quest_limpa(jsonb)', $a$coalesce(i.x->>'ob','') = 'true' ob,$a$, $a$coalesce(i.x->>'ob','') = 'true' ob, i.x->>'t' = 'm' and coalesce(i.x->>'tp','') = 'true' tp,$a$),
    ('public.odo_quest_limpa(jsonb)', $a$'ob',b.ob)$a$, $a$'ob',b.ob) || case when b.tp then '{"tp":true}'::jsonb else '{}'::jsonb end$a$),
    ('public.odo_rede_candidata(text,text,jsonb)', $a$else ac::numeric / jsonb_array_length(x->'c') end;$a$, $a$else greatest(0, ac - case when coalesce(x->>'tp','') = 'true' then k - ac else 0 end)::numeric / jsonb_array_length(x->'c') end;$a$),
    ('public.odo_rede_candidata(text,text,jsonb)', $a$r#>>'{}' ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}'$a$, $a$public.odo_resp_contato(r#>>'{}')$a$),
    ('public.odo_teste_responde(uuid,int,jsonb)', $a$p_r#>>'{}' ~* '@|whats|wa\.me|instagram|\.com|\(\d{2}\)|\d{4,5}[ .-]?\d{4}'$a$, $a$public.odo_resp_contato(p_r#>>'{}')$a$),
    ('public.odo_robos_anda(int)', $a$interval '15 days'$a$, $a$interval '3 days'$a$)) x(f, de, para) loop
    if to_regprocedure(r.f) is null then
      if r.f like '%robos%' then continue; end if;
      raise exception 'Falta a função %. Nada foi mudado.', r.f;
    end if;
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.para in d) > 0 then continue; end if;
    if (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 then raise exception 'A função % está diferente do esperado. Nada foi mudado.', r.f; end if;
    execute replace(d, r.de, r.para);
  end loop;
end $do$;
commit;
select 'ok: 123 pronta' as resultado;
