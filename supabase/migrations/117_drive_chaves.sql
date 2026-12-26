-- 117: guarda a chave de renovação do Google Drive, para a pessoa ligar uma vez e não desligar mais.
-- A chave vai cifrada pela função drive-ligar. RLS ligada e SEM política de propósito: nenhuma tela lê esta tabela, só o servidor.
-- Pode rodar mais de uma vez.
begin;
create table if not exists public.drive_chaves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chave text not null,
  criado_em timestamptz not null default now(),
  usado_em timestamptz not null default now()
);
alter table public.drive_chaves enable row level security;
revoke all on public.drive_chaves from public, anon, authenticated;
grant select, insert, update, delete on public.drive_chaves to service_role;
commit;
select 'ok: 117 pronta' as resultado;
