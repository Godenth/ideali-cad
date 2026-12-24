-- =====================================================================
-- 109 · Ideali CAD · Marketing: anúncios da Meta (só leitura, só master)
-- 1) meta_ads_diario: gasto e cliques por campanha e por dia.
--    Quem grava é a função meta-ads-metricas (service role).
-- 2) captura_leads.campanha: de qual campanha veio o contato.
-- 3) Agenda: a cada 3 horas, com o mesmo secret do instagram-metricas-hora.
-- Pode rodar mais de uma vez. Rodar o ARQUIVO INTEIRO.
-- Fazer o deploy da função meta-ads-metricas ANTES de rodar.
-- =====================================================================
create table if not exists public.meta_ads_diario (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid not null references auth.users(id) on delete cascade,
  conta_id      text not null,
  campanha_id   text not null,
  campanha_nome text not null default '',
  data          date not null,
  moeda         text not null default 'BRL',
  gasto         numeric(12,2) not null default 0,
  impressoes    int not null default 0,
  cliques       int not null default 0,
  cliques_link  int not null default 0,
  coletado_em   timestamptz not null default now(),
  constraint meta_ads_diario_uniq unique (cliente_id, campanha_id, data)
);
create index if not exists meta_ads_diario_data on public.meta_ads_diario (cliente_id, data desc);

alter table public.meta_ads_diario enable row level security;
revoke all on public.meta_ads_diario from anon, authenticated;
grant select on public.meta_ads_diario to authenticated;
grant all on public.meta_ads_diario to service_role;
drop policy if exists meta_ads_ler on public.meta_ads_diario;
create policy meta_ads_ler on public.meta_ads_diario for select to authenticated
  using (cliente_id = (select auth.uid()) and (select public.sou_admin()));

alter table public.captura_leads add column if not exists campanha text;
alter table public.captura_leads drop constraint if exists captura_leads_campanha_tam;
alter table public.captura_leads add constraint captura_leads_campanha_tam check (char_length(campanha) <= 80);

do $$
declare cmd text;
begin
  select command into cmd from cron.job where jobname = 'instagram-metricas-hora';
  if cmd is null or cmd not like '%/instagram-metricas%' then
    raise notice 'agenda instagram-metricas-hora não encontrada: a dos anúncios NÃO foi criada';
    return;
  end if;
  perform cron.schedule('meta-ads-3h', '17 */3 * * *', replace(cmd, '/instagram-metricas', '/meta-ads-metricas'));
end $$;

select 'ok: 109 pronta' as resultado;
