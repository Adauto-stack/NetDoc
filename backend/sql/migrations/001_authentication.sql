create table if not exists public.usuarios (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  email      text not null unique,
  cargo      text not null check (cargo in ('administrador', 'gerente', 'visualizador')),
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

create table if not exists public.netdoc_bootstrap (
  id            smallint primary key check (id = 1),
  auth_user_id  uuid not null unique references auth.users(id) on delete cascade,
  email         text not null,
  expires_at    timestamptz not null
);

alter table public.usuarios enable row level security;
alter table public.netdoc_bootstrap enable row level security;
