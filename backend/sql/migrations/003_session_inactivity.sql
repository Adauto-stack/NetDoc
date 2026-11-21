-- Registra a última atividade autenticada para encerrar sessões após 14 dias sem acesso.
alter table public.usuarios
  add column if not exists ultima_atividade_em timestamptz not null default now();
