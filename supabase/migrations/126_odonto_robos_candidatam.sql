-- 126 · Conserto dos robôs que usam tudo (125): quem já tinha candidaturas antigas em aberto achava que estava ocupado e nunca se candidatava às vagas novas.
--   · conta só o que está em andamento com as empresas robôs que usam tudo;
--   · candidatura antiga sem questionário não é mais recusada sempre: a empresa decide meio a meio.
-- Só mexe nas funções dos robôs. Nada de pedidos, clientes nem pagamentos. Pode rodar mais de uma vez. Se rodar a 125 de novo, rode esta depois.
begin;
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.odo_robo_candidato(uuid,text,text)', $a$if n->>'status' is distinct from 'feita' then ab := ab + 1; end if;$a$, $a$if n->>'status' is distinct from 'feita' and exists (select 1 from public.odo_rede_contatos w join public.odo_robos z on z.user_id = w.para_user and z.tudo = 'empresa' where w.id = (c->>'id')::uuid and w.quest is not null) then ab := ab + 1; end if;$a$),
    ('public.odo_robo_empresa(uuid,text)', $a$if nv is null then -- robô comum que caiu nesta vaga: responde pela porcentagem$a$, $a$if nv is null then pct := coalesce(pct, round(random()*120)); -- robô comum que caiu nesta vaga: responde pela porcentagem$a$)) x(f, de, para) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.para in d) > 0 then continue; end if;
    if (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 then raise exception 'A função % está diferente do esperado. Nada foi mudado.', r.f; end if;
    execute replace(d, r.de, r.para);
  end loop;
end $do$;
commit;
select 'ok: 126 pronta' as resultado;
