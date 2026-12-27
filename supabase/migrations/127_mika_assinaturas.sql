-- 127: posts da Mika sem repetir. Guarda um código curto de cada texto criado (números, não dá para ler o post).
-- Serve só para o servidor perceber que um texto novo ficou parecido com um que já existe, da mesma pessoa ou de outra.
-- RLS ligada e SEM política de propósito: nenhuma tela lê esta tabela, só a função mika-escreve.
-- Pode rodar mais de uma vez.
begin;
create table if not exists public.mika_assinaturas (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  ab integer[] not null check (cardinality(ab) = 17),
  lg integer[] not null check (cardinality(lg) = 24),
  faixas integer[] not null check (cardinality(faixas) between 1 and 24)
);
create index if not exists mika_assinaturas_faixas on public.mika_assinaturas using gin (faixas);
create index if not exists mika_assinaturas_user on public.mika_assinaturas (user_id);
alter table public.mika_assinaturas enable row level security;
revoke all on public.mika_assinaturas from public, anon, authenticated;
grant select, insert, delete on public.mika_assinaturas to service_role;
commit;
select 'ok: 127 pronta' as resultado;
