-- =====================================================================================
-- 132 · Ideali Odonto · Certificado da prótese com QR code
-- Para todos os laboratórios. Nada da Inove.
--
-- O laboratório emite o certificado de um pedido pronto ou entregue. Quem tem o QR (link com código secreto de 32 letras) vê, sem login:
-- PRIMEIRO nome do paciente, trabalho, dentes, cor, material, lote e garantia (se o laboratório escrever), laboratório e clínica.
-- Nunca sai: nome completo, telefone, valor, observação, número do pedido ou qualquer código interno.
-- O laboratório pode cancelar quando quiser: o QR para de abrir. Pedido excluído também para. Pode rodar mais de uma vez.
-- =====================================================================================
begin;

create table if not exists public.odo_certificados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pedido_id uuid not null unique references public.odo_pedidos(id) on delete cascade,
  codigo text not null unique check (codigo ~ '^[0-9a-f]{32}$'),
  nome text check (char_length(nome) <= 30),
  trabalho text not null check (char_length(trabalho) <= 120),
  dentes smallint[] check (cardinality(dentes) <= 32),
  cor text check (char_length(cor) <= 20),
  material text check (char_length(material) <= 60),
  lote text check (char_length(lote) <= 40),
  garantia text check (char_length(garantia) <= 80),
  laboratorio text check (char_length(laboratorio) <= 120),
  clinica text check (char_length(clinica) <= 120),
  emitido_em timestamptz not null default now(),
  cancelado_em timestamptz);
create index if not exists odo_certificados_user on public.odo_certificados(user_id);
alter table public.odo_certificados enable row level security;
revoke all on public.odo_certificados from public, anon, authenticated;
grant select on public.odo_certificados to authenticated;
drop policy if exists odo_certificados_dono on public.odo_certificados;
create policy odo_certificados_dono on public.odo_certificados for select to authenticated using (user_id = (select public.odo_conta()));

-- só o primeiro nome, sem título ("Dra. MARIA de Souza" vira "Maria"); iniciais ficam como estão
create or replace function public.odo_primeiro_nome(t text) returns text language sql immutable set search_path = '' as $$
  select case when p ~ '\.' then left(p, 30) else left(initcap(p), 30) end
    from (select split_part(regexp_replace(regexp_replace(trim(coalesce(t, '')), '\s+', ' ', 'g'), '^((dr|dra|sr|sra|srta)\.?|dona|seu) ', '', 'i'), ' ', 1) as p) x;
$$;
revoke all on function public.odo_primeiro_nome(text) from public, anon, authenticated;

-- emite ou atualiza (o código do QR continua o mesmo, para não perder a etiqueta já impressa; se estava cancelado, nasce um código novo)
create or replace function public.odo_cert_emite(p_pedido uuid, p_dados jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare conta uuid := public.odo_conta(); p public.odo_pedidos; c public.odo_certificados; lab text; cli text; novo text := replace(gen_random_uuid()::text, '-', '');
  d jsonb := coalesce(p_dados, '{}'::jsonb); trab text;
begin
  if auth.uid() is null then raise exception 'sem_acesso'; end if;
  select * into p from public.odo_pedidos where id = p_pedido and user_id = conta and apagado is not true;
  if p.id is null then raise exception 'sem_acesso'; end if;
  if p.status not in ('finalizado', 'entregue') then raise exception 'nao_pronto'; end if;
  select e.nome into lab from public.odo_empresas e where e.user_id = conta order by e.id limit 1;
  if coalesce(trim(lab), '') = '' then raise exception 'sem_laboratorio'; end if;
  if coalesce((d->>'clinica')::boolean, true) then
    select coalesce(k.nome, p.cliente_nome) into cli from (select 1) z left join public.odo_clientes k on k.id = p.cliente_id and k.user_id = conta;
  end if;
  trab := left(coalesce(nullif(trim(d->>'trabalho'), ''), nullif(trim(p.trabalho), ''), 'Prótese dentária'), 120);
  insert into public.odo_certificados as t (user_id, pedido_id, codigo, nome, trabalho, dentes, cor, material, lote, garantia, laboratorio, clinica)
  values (conta, p.id, novo, nullif(public.odo_primeiro_nome(p.paciente), ''), trab, p.dentes, nullif(trim(p.cor), ''),
          left(nullif(trim(coalesce(d->>'material', p.material)), ''), 60), left(nullif(trim(d->>'lote'), ''), 40), left(nullif(trim(d->>'garantia'), ''), 80),
          left(trim(lab), 120), left(nullif(trim(cli), ''), 120))
  on conflict (pedido_id) do update set
    codigo = case when t.cancelado_em is null then t.codigo else excluded.codigo end,
    emitido_em = case when t.cancelado_em is null then t.emitido_em else now() end, cancelado_em = null,
    nome = excluded.nome, trabalho = excluded.trabalho, dentes = excluded.dentes, cor = excluded.cor, material = excluded.material,
    lote = excluded.lote, garantia = excluded.garantia, laboratorio = excluded.laboratorio, clinica = excluded.clinica
  returning * into c;
  return to_jsonb(c) - 'user_id';
end $$;
revoke all on function public.odo_cert_emite(uuid, jsonb) from public, anon;
grant execute on function public.odo_cert_emite(uuid, jsonb) to authenticated;

create or replace function public.odo_cert_cancela(p_pedido uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem_acesso'; end if;
  update public.odo_certificados set cancelado_em = now() where pedido_id = p_pedido and user_id = public.odo_conta() and cancelado_em is null;
  return found;
end $$;
revoke all on function public.odo_cert_cancela(uuid) from public, anon;
grant execute on function public.odo_cert_cancela(uuid) to authenticated;

-- leitura pública: só com o código inteiro. Código errado, cancelado ou de pedido excluído devolve nulo, sem dizer qual foi o caso
create or replace function public.odo_cert_ver(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nome', c.nome, 'trabalho', c.trabalho, 'dentes', to_jsonb(coalesce(c.dentes, '{}'::smallint[])), 'cor', c.cor, 'material', c.material,
           'lote', c.lote, 'garantia', c.garantia, 'laboratorio', c.laboratorio, 'clinica', c.clinica, 'emitido_em', (c.emitido_em at time zone 'America/Sao_Paulo')::date)
    from public.odo_certificados c join public.odo_pedidos p on p.id = c.pedido_id
   where p_codigo ~ '^[0-9a-f]{32}$' and c.codigo = p_codigo and c.cancelado_em is null and p.apagado is not true;
$$;
revoke all on function public.odo_cert_ver(text) from public;
grant execute on function public.odo_cert_ver(text) to anon, authenticated;

commit;
