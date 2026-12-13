-- =====================================================================
-- 106 · Ideali CAD · Nome do dentista (Dr./Dra.) no pedido.
-- O cliente pode ser um laboratório ou uma clínica com vários dentistas;
-- este campo guarda qual dentista mandou o caso (opcional, até 80 letras).
-- Cada conta continua vendo só os próprios pedidos (RLS da tabela não muda).
-- Pode rodar de novo.
-- =====================================================================
alter table public.pedidos add column if not exists dentista text
  check (dentista is null or char_length(dentista) <= 80);
comment on column public.pedidos.dentista is 'Dentista (Dr./Dra.) que mandou o caso. Opcional. Visível só para o dono da conta.';
select 'ok: 106 aplicada' as resultado;
