-- ============================================================
-- NetDocs - esquema do banco de dados (PostgreSQL / Supabase)
-- Ordem de criação (respeita as dependências):
--   locais -> racks -> switches / patch_panels -> pontos_rede
--   -> testes_certificacao
-- ============================================================

-- (Somente em desenvolvimento) Para recomeçar do zero, descomente:
-- drop table if exists testes_certificacao, pontos_rede, patch_panels,
--                      switches, racks, locais cascade;
-- drop function if exists validar_portas_ponto();

-- ------------------------------------------------------------
-- LOCAIS: ambientes da escola por onde a rede passa
-- ------------------------------------------------------------
create table locais (
  id         bigint generated always as identity primary key,
  nome       text not null,
  andar      text not null check (andar in ('Andar 1', 'Andar 2')),
  descricao  text,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now(),
  constraint locais_nome_andar_unico unique (nome, andar)
);

-- ------------------------------------------------------------
-- RACKS (ocupação e nº de equipamentos são calculados, não guardados)
-- ------------------------------------------------------------
create table racks (
  id           bigint generated always as identity primary key,
  nome         text not null unique,
  local_id     bigint references locais(id) on delete set null,
  tamanho_u    integer not null
               check (tamanho_u in (4, 6, 8, 9, 12, 16, 20, 24, 27, 32, 36, 42, 44, 45, 47, 48)),
  temperatura  numeric(4,1),
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now()
);

-- ------------------------------------------------------------
-- SWITCHES
-- ------------------------------------------------------------
create table switches (
  id            bigint generated always as identity primary key,
  nome          text not null unique,
  modelo        text not null,
  rack_id       bigint not null references racks(id) on delete restrict,
  ip            inet not null unique,
  uplink        text not null,
  portas_total  integer not null check (portas_total > 0),
  rack_posicao_u integer check (rack_posicao_u is null or rack_posicao_u >= 1),
  altura_u      integer not null default 1 check (altura_u >= 1),
  ativo         boolean not null default true,
  status        text not null default 'Online'
                check (status in ('Online', 'Manutenção', 'Offline')),
  criado_em     timestamptz not null default now()
);

-- ------------------------------------------------------------
-- PATCH PANELS
-- ------------------------------------------------------------
create table patch_panels (
  id            bigint generated always as identity primary key,
  nome          text not null unique,
  rack_id       bigint not null references racks(id) on delete restrict,
  portas_total  integer not null check (portas_total > 0),
  rack_posicao_u integer check (rack_posicao_u is null or rack_posicao_u >= 1),
  altura_u      integer not null default 1 check (altura_u >= 1),
  categoria     text not null check (categoria in ('Cat5e', 'Cat6', 'Cat6A')),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now()
);

-- ------------------------------------------------------------
-- PONTOS DE REDE
-- Uma porta de patch panel / switch só pode ser usada por um ponto.
-- ------------------------------------------------------------
create table pontos_rede (
  id              bigint generated always as identity primary key,
  nome            text not null unique,
  local_id        bigint references locais(id) on delete set null,
  patch_panel_id  bigint references patch_panels(id) on delete restrict,
  porta_pp        integer check (porta_pp is null or porta_pp > 0),
  switch_id       bigint references switches(id) on delete restrict,
  porta_sw        integer check (porta_sw is null or porta_sw > 0),
  categoria       text not null check (categoria in ('Cat5e', 'Cat6', 'Cat6A')),
  status          text not null default 'Ativo'
                  check (status in ('Ativo', 'Inativo', 'Defeito', 'Reservado')),
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now(),
  constraint pontos_patch_panel_porta_pareados check ((patch_panel_id is null) = (porta_pp is null)),
  constraint pontos_switch_porta_pareados check ((switch_id is null) = (porta_sw is null)),
  constraint pontos_porta_pp_unica unique (patch_panel_id, porta_pp),
  constraint pontos_porta_sw_unica unique (switch_id, porta_sw)
);

-- A porta precisa existir no equipamento (um CHECK comum não enxerga outra
-- tabela, por isso usamos um gatilho).
create or replace function validar_portas_ponto()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  total_pp integer;
  total_sw integer;
begin
  if new.patch_panel_id is not null then
    select portas_total into total_pp from patch_panels where id = new.patch_panel_id;
    if total_pp is null or new.porta_pp > total_pp then
      raise exception 'A porta % não existe no patch panel selecionado.', new.porta_pp
        using errcode = '23514';
    end if;
  end if;

  if new.switch_id is not null then
    select portas_total into total_sw from switches where id = new.switch_id;
    if total_sw is null or new.porta_sw > total_sw then
      raise exception 'A porta % não existe no switch selecionado.', new.porta_sw
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_validar_portas_ponto
before insert or update on pontos_rede
for each row execute function validar_portas_ponto();

-- ------------------------------------------------------------
-- TESTES DE CERTIFICAÇÃO (laudos)
-- A regra "data não pode ser futura" fica na API (CHECK com current_date
-- causa problemas em backup/restauração).
-- ------------------------------------------------------------
create table testes_certificacao (
  id            bigint generated always as identity primary key,
  laudo         text not null unique,
  ponto_id      bigint not null references pontos_rede(id) on delete restrict,
  norma         text not null
                check (norma in ('TIA-568.2-D', 'ISO 11801 Cat6', 'ISO 11801 Cat6A')),
  next_db       numeric(5,1) not null check (next_db > 0),
  atenuacao_db  numeric(5,1) not null check (atenuacao_db > 0),
  data_teste    date not null,
  tecnico       text not null,
  resultado     text not null check (resultado in ('PASS', 'FAIL')),
  criado_em     timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ÍNDICES nas chaves estrangeiras (o Postgres não cria sozinho).
-- As FKs de pontos_rede para patch panel e switch já são cobertas
-- pelas restrições UNIQUE acima.
-- ------------------------------------------------------------
create index idx_racks_local           on racks (local_id);
create index idx_switches_rack         on switches (rack_id);
create index idx_patch_panels_rack     on patch_panels (rack_id);
create index idx_pontos_rede_local     on pontos_rede (local_id);
create index idx_testes_ponto          on testes_certificacao (ponto_id);

-- Ocupação física dos racks: rack_posicao_u é a unidade superior do equipamento.
create or replace function public.validar_ocupacao_u_equipamento()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  total_u integer;
  conflito boolean;
begin
  select tamanho_u into total_u
  from public.racks
  where id = new.rack_id
  for update;

  if total_u is null then
    raise exception 'Rack não encontrado para validar a ocupação em U.'
      using errcode = '23503';
  end if;

  if new.altura_u > total_u then
    raise exception 'RACK_U: a altura de %U excede a capacidade de %U do rack.',
      new.altura_u, total_u
      using errcode = '23514';
  end if;

  if new.rack_posicao_u is null then
    return new;
  end if;

  if new.rack_posicao_u > total_u or new.rack_posicao_u - new.altura_u + 1 < 1 then
    raise exception 'RACK_U: % ocupa U% até U%, fora da capacidade de %U do rack.',
      new.nome, new.rack_posicao_u, new.rack_posicao_u - new.altura_u + 1, total_u
      using errcode = '23514';
  end if;

  if tg_table_name = 'switches' then
    select exists (
      select 1 from public.switches s
      where s.rack_id = new.rack_id and s.id <> new.id and s.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= s.rack_posicao_u
        and s.rack_posicao_u - s.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.patch_panels p
      where p.rack_id = new.rack_id and p.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= p.rack_posicao_u
        and p.rack_posicao_u - p.altura_u + 1 <= new.rack_posicao_u
    ) into conflito;
  else
    select exists (
      select 1 from public.patch_panels p
      where p.rack_id = new.rack_id and p.id <> new.id and p.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= p.rack_posicao_u
        and p.rack_posicao_u - p.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.switches s
      where s.rack_id = new.rack_id and s.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= s.rack_posicao_u
        and s.rack_posicao_u - s.altura_u + 1 <= new.rack_posicao_u
    ) into conflito;
  end if;

  if conflito then
    raise exception 'RACK_U: a faixa U%–U% já está ocupada por outro equipamento.',
      new.rack_posicao_u, new.rack_posicao_u - new.altura_u + 1
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.validar_reducao_tamanho_rack()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  fora_da_capacidade text;
begin
  if new.tamanho_u = old.tamanho_u then
    return new;
  end if;

  select string_agg(equipamento, ', ') into fora_da_capacidade
  from (
    select 'Switch ' || nome || ' (' ||
      case when rack_posicao_u is null then 'sem posição' else 'U' || rack_posicao_u end ||
      ', ' || altura_u || 'U)' as equipamento
    from public.switches
    where rack_id = old.id and (rack_posicao_u > new.tamanho_u or altura_u > new.tamanho_u)
    union all
    select 'Patch panel ' || nome || ' (' ||
      case when rack_posicao_u is null then 'sem posição' else 'U' || rack_posicao_u end ||
      ', ' || altura_u || 'U)'
    from public.patch_panels
    where rack_id = old.id and (rack_posicao_u > new.tamanho_u or altura_u > new.tamanho_u)
  ) instalados;

  if fora_da_capacidade is not null then
    raise exception 'RACK_U: o novo tamanho de %U deixaria fora da capacidade: %.',
      new.tamanho_u, fora_da_capacidade
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger trg_validar_ocupacao_u_switch
before insert or update of rack_id, rack_posicao_u, altura_u on public.switches
for each row execute function public.validar_ocupacao_u_equipamento();

create trigger trg_validar_ocupacao_u_patch_panel
before insert or update of rack_id, rack_posicao_u, altura_u on public.patch_panels
for each row execute function public.validar_ocupacao_u_equipamento();

create trigger trg_validar_reducao_tamanho_rack
before update of tamanho_u on public.racks
for each row execute function public.validar_reducao_tamanho_rack();

-- ------------------------------------------------------------
-- SEGURANÇA: RLS ligado e SEM políticas = a API pública do Supabase
-- não enxerga nada. Só o nosso backend (conexão direta) acessa os dados.
-- ------------------------------------------------------------
alter table locais               enable row level security;
alter table racks                enable row level security;
alter table switches             enable row level security;
alter table patch_panels         enable row level security;
alter table pontos_rede          enable row level security;
alter table testes_certificacao  enable row level security;

-- ------------------------------------------------------------
-- USUÁRIOS DO SISTEMA (autenticação por Supabase Auth)
-- ------------------------------------------------------------
create table usuarios (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  email      text not null unique,
  cargo      text not null check (cargo in ('administrador', 'gerente', 'visualizador')),
  ativo      boolean not null default true,
  ultima_atividade_em timestamptz not null default now(),
  criado_em  timestamptz not null default now()
);

create table manutencao_codigo_contadores (
  prefixo text primary key,
  ultimo_numero bigint not null check (ultimo_numero > 0)
);

create table manutencao_ocorrencias (
  id bigint generated always as identity primary key,
  codigo text not null unique,
  tipo_alvo text not null check (tipo_alvo in ('rack', 'switch', 'patch_panel', 'dispositivo', 'ponto_rede')),
  alvo_id text not null,
  alvo_nome text not null,
  local_id bigint references locais(id) on delete set null,
  local_nome text not null,
  andar text check (andar is null or andar in ('Andar 1', 'Andar 2')),
  motivo_codigo text not null,
  motivo text not null,
  outro_motivo text,
  descricao text not null,
  prioridade text not null check (prioridade in ('alta', 'media', 'baixa')),
  classificacao text not null check (classificacao in ('manutencao', 'risco', 'emergencia')),
  status text not null default 'ocorrencia'
    check (status in ('ocorrencia', 'em_andamento', 'resolvido')),
  origem text not null default 'manual' check (origem in ('manual', 'temperatura')),
  criado_por uuid references usuarios(id) on delete set null,
  criado_por_nome text not null,
  criado_por_cargo text not null check (criado_por_cargo in ('administrador', 'gerente', 'sistema')),
  criado_em timestamptz not null default now(),
  responsavel_id uuid references usuarios(id) on delete set null,
  responsavel_nome text,
  inicio_em timestamptz,
  resolvido_por uuid references usuarios(id) on delete set null,
  resolvido_por_nome text,
  solucao text,
  resolvido_em timestamptz,
  constraint manutencao_transicao_valida check (
    (status = 'ocorrencia' and responsavel_id is null and inicio_em is null
      and solucao is null and resolvido_em is null)
    or (status = 'em_andamento' and responsavel_nome is not null and inicio_em is not null
      and solucao is null and resolvido_em is null)
    or (status = 'resolvido' and responsavel_nome is not null and inicio_em is not null
      and length(btrim(solucao)) > 0 and resolvido_em is not null)
  )
);

create index idx_manutencao_ocorrencias_status_data
  on manutencao_ocorrencias (status, criado_em desc);
create index idx_manutencao_ocorrencias_alvo
  on manutencao_ocorrencias (tipo_alvo, alvo_id, criado_em desc);

alter table manutencao_codigo_contadores enable row level security;
alter table manutencao_ocorrencias enable row level security;
revoke all on table manutencao_codigo_contadores from anon, authenticated;
revoke all on table manutencao_ocorrencias from anon, authenticated;
revoke all on sequence manutencao_ocorrencias_id_seq from anon, authenticated;

create or replace function public.proximo_codigo_manutencao(prefixo text)
returns text
language plpgsql
set search_path = public
as $$
declare
  numero bigint;
begin
  if prefixo !~ '^[A-Z0-9-]{1,80}$' then
    raise exception 'Prefixo de ocorrência inválido.';
  end if;

  insert into public.manutencao_codigo_contadores (prefixo, ultimo_numero)
  values (prefixo, 1)
  on conflict on constraint manutencao_codigo_contadores_pkey do update
    set ultimo_numero = public.manutencao_codigo_contadores.ultimo_numero + 1
  returning ultimo_numero into numero;

  return prefixo || case when numero < 100 then lpad(numero::text, 2, '0') else numero::text end;
end;
$$;

create or replace function public.registrar_risco_temperatura_rack()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  local_nome text;
  local_andar text;
  local_chave bigint;
  ocorrencia_id bigint;
  nivel text;
  prioridade_atual text;
begin
  if new.temperatura is null or new.temperatura < 31 or not new.ativo then
    return new;
  end if;

  nivel := case when new.temperatura > 35 then 'emergencia' else 'risco' end;
  prioridade_atual := case when new.temperatura > 35 then 'alta' else 'media' end;

  if tg_op = 'UPDATE' and old.ativo and old.temperatura >= 31 then
    update public.manutencao_ocorrencias
    set classificacao = nivel,
        prioridade = prioridade_atual,
        descricao = format('Temperatura do rack em %s °C.', new.temperatura)
    where tipo_alvo = 'rack' and alvo_id = new.id::text
      and origem = 'temperatura' and motivo_codigo = 'TEMP'
      and status <> 'resolvido'
    returning id into ocorrencia_id;
    return new;
  end if;

  select id into ocorrencia_id
  from public.manutencao_ocorrencias
  where tipo_alvo = 'rack' and alvo_id = new.id::text
    and origem = 'temperatura' and motivo_codigo = 'TEMP'
    and status <> 'resolvido'
  order by id desc
  limit 1
  for update;

  if ocorrencia_id is not null then
    update public.manutencao_ocorrencias
    set classificacao = nivel,
        prioridade = prioridade_atual,
        descricao = format('Temperatura do rack em %s °C.', new.temperatura)
    where id = ocorrencia_id;
    return new;
  end if;

  select l.id, l.nome, l.andar
  into local_chave, local_nome, local_andar
  from public.locais l
  where l.id = new.local_id and l.ativo = true;

  insert into public.manutencao_ocorrencias (
    codigo, tipo_alvo, alvo_id, alvo_nome, local_id, local_nome, andar,
    motivo_codigo, motivo, descricao, prioridade, classificacao, origem,
    criado_por_nome, criado_por_cargo
  )
  values (
    public.proximo_codigo_manutencao('RACK-TEMP'),
    'rack', new.id::text, new.nome, local_chave,
    coalesce(local_nome, 'Não Atribuído'), local_andar,
    'TEMP', 'Temperatura elevada',
    format('Temperatura do rack em %s °C.', new.temperatura),
    prioridade_atual, nivel, 'temperatura', 'Sistema', 'sistema'
  );
  return new;
end;
$$;

create trigger trg_risco_temperatura_rack
after insert or update of temperatura, ativo on racks
for each row
when (new.ativo and new.temperatura >= 31)
execute function public.registrar_risco_temperatura_rack();

-- Histórico administrativo; snapshots são mantidos apenas no backend.
create table historico_acoes (
  id              bigint generated always as identity primary key,
  entidade        text not null check (entidade in (
    'local', 'rack', 'switch', 'patch_panel', 'ponto_rede',
    'dispositivo', 'teste', 'topologia', 'etiqueta_modelo', 'cabeamento'
  )),
  entidade_id     text not null,
  acao            text not null check (acao in ('criar', 'editar', 'excluir', 'desativar', 'layout')),
  descricao       text not null,
  antes           jsonb,
  depois          jsonb,
  usuario_id      uuid references usuarios(id) on delete set null,
  usuario_nome    text not null,
  usuario_cargo   text not null check (usuario_cargo in ('administrador', 'gerente')),
  criado_em       timestamptz not null default now(),
  expira_em       timestamptz not null default (now() + interval '14 days'),
  desfeito_em     timestamptz,
  desfeito_por    uuid references usuarios(id) on delete set null
);

create index idx_historico_acoes_criado_em on historico_acoes (criado_em desc);
create index idx_historico_acoes_entidade
  on historico_acoes (entidade, entidade_id, criado_em desc);
create index idx_historico_acoes_expiracao on historico_acoes (expira_em);

alter table historico_acoes enable row level security;
revoke all on table historico_acoes from anon, authenticated;
revoke all on sequence historico_acoes_id_seq from anon, authenticated;

create extension if not exists pg_cron;

select cron.schedule(
  'netdocs-expire-history-actions',
  '20 3 * * *',
  $job$
    delete from public.historico_acoes
    where expira_em <= now();
  $job$
);

create table netdoc_bootstrap (
  id            smallint primary key check (id = 1),
  auth_user_id  uuid not null unique references auth.users(id) on delete cascade,
  email         text not null,
  expires_at    timestamptz not null
);

alter table usuarios enable row level security;
alter table netdoc_bootstrap enable row level security;

-- ------------------------------------------------------------
-- VERSÕES DOS RELATÓRIOS (arquivos binários gerados pelo backend)
-- ------------------------------------------------------------
create table relatorios_versoes (
  id            bigint generated always as identity primary key,
  tipo          text not null check (tipo in (
    'inventario-pontos',
    'laudos-certificacao',
    'mapa-portas-switches',
    'memorial-descritivo'
  )),
  titulo        text not null,
  observacao    text,
  nome_arquivo  text not null,
  mime_type     text not null,
  conteudo      bytea not null,
  gerado_por    uuid references usuarios(id) on delete set null,
  criado_em     timestamptz not null default now(),
  expira_em     timestamptz
);

create index idx_relatorios_versoes_tipo_data
  on relatorios_versoes (tipo, criado_em desc);
create index idx_relatorios_versoes_expiracao
  on relatorios_versoes (expira_em) where expira_em is not null;

create table relatorios_salvos (
  versao_id  bigint not null references relatorios_versoes(id) on delete cascade,
  usuario_id uuid not null references usuarios(id) on delete cascade,
  salvo_em   timestamptz not null default now(),
  primary key (versao_id, usuario_id)
);

alter table relatorios_versoes enable row level security;
alter table relatorios_salvos enable row level security;
revoke all on table relatorios_versoes from anon, authenticated;
revoke all on table relatorios_salvos from anon, authenticated;
revoke all on sequence relatorios_versoes_id_seq from anon, authenticated;

-- ------------------------------------------------------------
-- NOVAS FUNCIONALIDADES: dispositivos e layout visual da topologia
-- Os IPs, leases, reservas e exclusões DHCP ficam fora deste escopo
-- até que exista um servidor DHCP definido para integração real.
-- ------------------------------------------------------------
create table dispositivos (
  id              bigint generated always as identity primary key,
  identificacao   text not null unique,
  categoria       text not null check (categoria in ('final', 'rede')),
  tipo            text not null,
  local_id        bigint references locais(id) on delete set null,
  rack_id         bigint references racks(id) on delete set null,
  rack_posicao_u  integer check (rack_posicao_u is null or (rack_id is not null and rack_posicao_u >= 1)),
  altura_u        integer not null default 1 check (altura_u between 1 and 48),
  ponto_rede_id   bigint references pontos_rede(id) on delete set null,
  status          text not null default 'Ativo'
                  check (status in ('Ativo', 'Inativo', 'Manutenção')),
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  constraint dispositivos_tipo_categoria_check check (
    (categoria = 'final' and tipo in ('Computador', 'Impressora', 'Servidor', 'Outro'))
    or (categoria = 'rede' and tipo in ('Access Point', 'Roteador', 'Outro'))
  ),
  constraint dispositivos_rack_servidor_check
    check (
      (categoria = 'final' and tipo = 'Servidor')
      or (categoria = 'rede' and tipo = 'Roteador' and rack_id is not null)
      or (rack_id is null and rack_posicao_u is null and altura_u = 1)
    )
);

create index idx_dispositivos_local on dispositivos (local_id);
create index idx_dispositivos_ponto_rede on dispositivos (ponto_rede_id)
  where ponto_rede_id is not null;
create index idx_dispositivos_rack on dispositivos (rack_id)
  where rack_id is not null;

create or replace function public.limpar_posicao_servidor_sem_rack()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.rack_id is null then
    new.rack_posicao_u := null;
  end if;
  return new;
end;
$$;

create trigger trg_limpar_posicao_servidor_sem_rack
before insert or update of rack_id on dispositivos
for each row
execute function public.limpar_posicao_servidor_sem_rack();

create or replace function public.validar_ocupacao_u_equipamento()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  total_u integer;
  conflito boolean;
  nome_equipamento text;
begin
  select tamanho_u into total_u
  from public.racks
  where id = new.rack_id
  for update;

  if total_u is null then
    raise exception 'Rack não encontrado para validar a ocupação em U.'
      using errcode = '23503';
  end if;

  if new.altura_u > total_u then
    raise exception 'RACK_U: a altura de %U excede a capacidade de %U do rack.',
      new.altura_u, total_u
      using errcode = '23514';
  end if;

  if new.rack_posicao_u is null then
    return new;
  end if;

  nome_equipamento := coalesce(to_jsonb(new)->>'nome', to_jsonb(new)->>'identificacao');
  if new.rack_posicao_u > total_u or new.rack_posicao_u - new.altura_u + 1 < 1 then
    raise exception 'RACK_U: % ocupa U% até U%, fora da capacidade de %U do rack.',
      nome_equipamento, new.rack_posicao_u, new.rack_posicao_u - new.altura_u + 1, total_u
      using errcode = '23514';
  end if;

  if tg_table_name = 'switches' then
    select exists (
      select 1 from public.switches s
      where s.rack_id = new.rack_id and s.id <> new.id and s.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= s.rack_posicao_u
        and s.rack_posicao_u - s.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.patch_panels p
      where p.rack_id = new.rack_id and p.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= p.rack_posicao_u
        and p.rack_posicao_u - p.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.dispositivos d
      where d.rack_id = new.rack_id and d.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= d.rack_posicao_u
        and d.rack_posicao_u - d.altura_u + 1 <= new.rack_posicao_u
    ) into conflito;
  elsif tg_table_name = 'patch_panels' then
    select exists (
      select 1 from public.patch_panels p
      where p.rack_id = new.rack_id and p.id <> new.id and p.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= p.rack_posicao_u
        and p.rack_posicao_u - p.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.switches s
      where s.rack_id = new.rack_id and s.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= s.rack_posicao_u
        and s.rack_posicao_u - s.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.dispositivos d
      where d.rack_id = new.rack_id and d.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= d.rack_posicao_u
        and d.rack_posicao_u - d.altura_u + 1 <= new.rack_posicao_u
    ) into conflito;
  else
    select exists (
      select 1 from public.dispositivos d
      where d.rack_id = new.rack_id and d.id <> new.id and d.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= d.rack_posicao_u
        and d.rack_posicao_u - d.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.switches s
      where s.rack_id = new.rack_id and s.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= s.rack_posicao_u
        and s.rack_posicao_u - s.altura_u + 1 <= new.rack_posicao_u
      union all
      select 1 from public.patch_panels p
      where p.rack_id = new.rack_id and p.rack_posicao_u is not null
        and new.rack_posicao_u - new.altura_u + 1 <= p.rack_posicao_u
        and p.rack_posicao_u - p.altura_u + 1 <= new.rack_posicao_u
    ) into conflito;
  end if;

  if conflito then
    raise exception 'RACK_U: a faixa U%–U% já está ocupada por outro equipamento.',
      new.rack_posicao_u, new.rack_posicao_u - new.altura_u + 1
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.validar_reducao_tamanho_rack()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  fora_da_capacidade text;
begin
  if new.tamanho_u = old.tamanho_u then
    return new;
  end if;

  select string_agg(equipamento, ', ') into fora_da_capacidade
  from (
    select 'Switch ' || nome || ' (' ||
      case when rack_posicao_u is null then 'sem posição' else 'U' || rack_posicao_u end ||
      ', ' || altura_u || 'U)' as equipamento
    from public.switches
    where rack_id = old.id and (rack_posicao_u > new.tamanho_u or altura_u > new.tamanho_u)
    union all
    select 'Patch panel ' || nome || ' (' ||
      case when rack_posicao_u is null then 'sem posição' else 'U' || rack_posicao_u end ||
      ', ' || altura_u || 'U)'
    from public.patch_panels
    where rack_id = old.id and (rack_posicao_u > new.tamanho_u or altura_u > new.tamanho_u)
    union all
    select 'Servidor ' || identificacao || ' (' ||
      case when rack_posicao_u is null then 'sem posição' else 'U' || rack_posicao_u end ||
      ', ' || altura_u || 'U)'
    from public.dispositivos
    where rack_id = old.id and (rack_posicao_u > new.tamanho_u or altura_u > new.tamanho_u)
  ) instalados;

  if fora_da_capacidade is not null then
    raise exception 'RACK_U: o novo tamanho de %U deixaria fora da capacidade: %.',
      new.tamanho_u, fora_da_capacidade
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger trg_validar_ocupacao_u_dispositivo
before insert or update of rack_id, rack_posicao_u, altura_u on public.dispositivos
for each row
when (new.rack_id is not null)
execute function public.validar_ocupacao_u_equipamento();

create table cabos (
  id bigint generated always as identity primary key,
  codigo text not null unique check (char_length(btrim(codigo)) between 1 and 80),
  tipo text not null check (tipo in ('horizontal', 'backbone', 'patch_cord')),
  comprimento_m numeric(8,2) not null check (comprimento_m > 0),
  status text not null default 'Ativo'
    check (status in ('Ativo', 'Inativo', 'Defeito', 'Reservado')),
  local_origem_id bigint references locais(id) on delete restrict,
  rack_origem_id bigint references racks(id) on delete restrict,
  rack_destino_id bigint references racks(id) on delete restrict,
  rack_id bigint references racks(id) on delete restrict,
  patch_panel_id bigint references patch_panels(id) on delete restrict,
  porta_patch_panel integer check (porta_patch_panel is null or porta_patch_panel > 0),
  ponto_rede_id bigint references pontos_rede(id) on delete restrict,
  meio text check (meio is null or meio in ('cobre', 'fibra_optica')),
  categoria text check (categoria is null or categoria in ('Cat5e', 'Cat6', 'Cat6A')),
  tipo_fibra text check (tipo_fibra is null or tipo_fibra in ('OM1', 'OM2', 'OM3', 'OM4', 'OM5', 'OS1', 'OS2')),
  quantidade_fibras integer check (quantidade_fibras is null or quantidade_fibras > 0),
  terminacao_origem text,
  terminacao_destino text,
  origem_tipo text check (origem_tipo is null or origem_tipo in ('patch_panel', 'switch', 'dispositivo', 'ponto', 'outro')),
  origem_patch_panel_id bigint references patch_panels(id) on delete restrict,
  origem_switch_id bigint references switches(id) on delete restrict,
  origem_dispositivo_id bigint references dispositivos(id) on delete restrict,
  origem_ponto_id bigint references pontos_rede(id) on delete restrict,
  origem_descricao text,
  origem_porta integer check (origem_porta is null or origem_porta > 0),
  destino_tipo text check (destino_tipo is null or destino_tipo in ('patch_panel', 'switch', 'dispositivo', 'ponto', 'outro')),
  destino_patch_panel_id bigint references patch_panels(id) on delete restrict,
  destino_switch_id bigint references switches(id) on delete restrict,
  destino_dispositivo_id bigint references dispositivos(id) on delete restrict,
  destino_ponto_id bigint references pontos_rede(id) on delete restrict,
  destino_descricao text,
  destino_porta integer check (destino_porta is null or destino_porta > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint cabos_campos_por_tipo_check check (
    (
      tipo = 'horizontal'
      and local_origem_id is not null and rack_destino_id is not null
      and patch_panel_id is not null and porta_patch_panel is not null
      and categoria is not null and meio is null and tipo_fibra is null
      and quantidade_fibras is null and rack_origem_id is null and rack_id is null
      and terminacao_origem is null and terminacao_destino is null
      and origem_tipo is null and destino_tipo is null
      and origem_patch_panel_id is null and origem_switch_id is null
      and origem_dispositivo_id is null and origem_ponto_id is null and origem_descricao is null and origem_porta is null
      and destino_patch_panel_id is null and destino_switch_id is null
      and destino_dispositivo_id is null and destino_ponto_id is null and destino_descricao is null and destino_porta is null
    )
    or (
      tipo = 'backbone'
      and rack_origem_id is not null and rack_destino_id is not null
      and rack_origem_id <> rack_destino_id and meio is not null
      and terminacao_origem is not null and terminacao_destino is not null
      and char_length(btrim(terminacao_origem)) > 0 and char_length(btrim(terminacao_destino)) > 0
      and local_origem_id is null and patch_panel_id is null and porta_patch_panel is null
      and ponto_rede_id is null and rack_id is null
      and origem_tipo is null and destino_tipo is null
      and origem_patch_panel_id is null and origem_switch_id is null
      and origem_dispositivo_id is null and origem_ponto_id is null and origem_descricao is null and origem_porta is null
      and destino_patch_panel_id is null and destino_switch_id is null
      and destino_dispositivo_id is null and destino_ponto_id is null and destino_descricao is null and destino_porta is null
      and (
        (meio = 'cobre' and categoria is not null and tipo_fibra is null and quantidade_fibras is null)
        or (meio = 'fibra_optica' and categoria is null and tipo_fibra is not null and quantidade_fibras is not null)
      )
    )
    or (
      tipo = 'patch_cord'
      and meio is not null and rack_origem_id is null and rack_destino_id is null
      and local_origem_id is null and patch_panel_id is null and porta_patch_panel is null
      and ponto_rede_id is null and terminacao_origem is null and terminacao_destino is null
      and (
        (meio = 'cobre' and categoria is not null and tipo_fibra is null and quantidade_fibras is null)
        or (meio = 'fibra_optica' and categoria is null and tipo_fibra is not null and quantidade_fibras is null)
      )
      and origem_tipo is not null and destino_tipo is not null
    )
  ),
  constraint cabos_extremidade_origem_check check (
    tipo <> 'patch_cord'
    or (
      (origem_tipo = 'patch_panel' and origem_patch_panel_id is not null
        and origem_switch_id is null and origem_dispositivo_id is null and origem_ponto_id is null
        and origem_descricao is null and origem_porta is not null)
      or (origem_tipo = 'switch' and origem_switch_id is not null
        and origem_patch_panel_id is null and origem_dispositivo_id is null and origem_ponto_id is null
        and origem_descricao is null and origem_porta is not null)
      or (origem_tipo = 'dispositivo' and origem_dispositivo_id is not null
        and origem_patch_panel_id is null and origem_switch_id is null and origem_ponto_id is null
        and origem_descricao is null and origem_porta is null)
      or (origem_tipo = 'ponto' and origem_ponto_id is not null
        and origem_patch_panel_id is null and origem_switch_id is null and origem_dispositivo_id is null
        and origem_descricao is null and origem_porta is null)
      or (origem_tipo = 'outro' and origem_descricao is not null and char_length(btrim(origem_descricao)) > 0
        and origem_patch_panel_id is null and origem_switch_id is null and origem_dispositivo_id is null
        and origem_ponto_id is null and origem_porta is null)
    )
  ),
  constraint cabos_extremidade_destino_check check (
    tipo <> 'patch_cord'
    or (
      (destino_tipo = 'patch_panel' and destino_patch_panel_id is not null
        and destino_switch_id is null and destino_dispositivo_id is null and destino_ponto_id is null
        and destino_descricao is null and destino_porta is not null)
      or (destino_tipo = 'switch' and destino_switch_id is not null
        and destino_patch_panel_id is null and destino_dispositivo_id is null and destino_ponto_id is null
        and destino_descricao is null and destino_porta is not null)
      or (destino_tipo = 'dispositivo' and destino_dispositivo_id is not null
        and destino_patch_panel_id is null and destino_switch_id is null and destino_ponto_id is null
        and destino_descricao is null and destino_porta is null)
      or (destino_tipo = 'ponto' and destino_ponto_id is not null
        and destino_patch_panel_id is null and destino_switch_id is null and destino_dispositivo_id is null
        and destino_descricao is null and destino_porta is null)
      or (destino_tipo = 'outro' and destino_descricao is not null and char_length(btrim(destino_descricao)) > 0
        and destino_patch_panel_id is null and destino_switch_id is null and destino_dispositivo_id is null
        and destino_ponto_id is null and destino_porta is null)
    )
  )
);

create unique index idx_cabos_horizontal_ponto_unico
  on cabos (ponto_rede_id) where tipo = 'horizontal' and ponto_rede_id is not null;
create unique index idx_cabos_horizontal_porta_pp_unica
  on cabos (patch_panel_id, porta_patch_panel) where tipo = 'horizontal';
create index idx_cabos_tipo_status on cabos (tipo, status);
create index idx_cabos_local_origem on cabos (local_origem_id) where local_origem_id is not null;
create index idx_cabos_racks on cabos (rack_origem_id, rack_destino_id);
create index idx_cabos_rack on cabos (rack_id) where rack_id is not null;
create index idx_cabos_patchcord_extremidades on cabos (
  origem_patch_panel_id, origem_switch_id, destino_patch_panel_id, destino_switch_id
) where tipo = 'patch_cord';

create or replace function public.validar_extremidades_patch_cord()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  portas integer;
  duplicado boolean;
begin
  if new.tipo <> 'patch_cord' then return new; end if;
  perform pg_advisory_xact_lock(631201, 1);

  if new.origem_patch_panel_id is not null then
    select portas_total into portas from public.patch_panels where id = new.origem_patch_panel_id and ativo;
    if portas is null or new.origem_porta > portas then
      raise exception 'CABEAMENTO: Patch Panel ou porta de origem inválida/inativa.' using errcode = '23514';
    end if;
  elsif new.origem_switch_id is not null then
    select portas_total into portas from public.switches where id = new.origem_switch_id and ativo;
    if portas is null or new.origem_porta > portas then
      raise exception 'CABEAMENTO: Switch ou porta de origem inválida/inativa.' using errcode = '23514';
    end if;
  end if;

  if new.destino_patch_panel_id is not null then
    select portas_total into portas from public.patch_panels where id = new.destino_patch_panel_id and ativo;
    if portas is null or new.destino_porta > portas then
      raise exception 'CABEAMENTO: Patch Panel ou porta de destino inválida/inativa.' using errcode = '23514';
    end if;
  elsif new.destino_switch_id is not null then
    select portas_total into portas from public.switches where id = new.destino_switch_id and ativo;
    if portas is null or new.destino_porta > portas then
      raise exception 'CABEAMENTO: Switch ou porta de destino inválida/inativa.' using errcode = '23514';
    end if;
  end if;

  if (new.origem_patch_panel_id is not null and new.origem_patch_panel_id = new.destino_patch_panel_id and new.origem_porta = new.destino_porta)
    or (new.origem_switch_id is not null and new.origem_switch_id = new.destino_switch_id and new.origem_porta = new.destino_porta)
    or (new.origem_dispositivo_id is not null and new.origem_dispositivo_id = new.destino_dispositivo_id)
    or (new.origem_ponto_id is not null and new.origem_ponto_id = new.destino_ponto_id)
    or (new.origem_tipo = 'outro' and new.origem_descricao = new.destino_descricao) then
    raise exception 'CABEAMENTO: origem e destino não podem ser a mesma extremidade.' using errcode = '23514';
  end if;

  select exists (
    select 1 from public.cabos c
    where c.tipo = 'patch_cord' and c.id <> coalesce(new.id, 0)
      and (
        (new.origem_patch_panel_id is not null and (
          (c.origem_patch_panel_id = new.origem_patch_panel_id and c.origem_porta = new.origem_porta)
          or (c.destino_patch_panel_id = new.origem_patch_panel_id and c.destino_porta = new.origem_porta)))
        or (new.origem_switch_id is not null and (
          (c.origem_switch_id = new.origem_switch_id and c.origem_porta = new.origem_porta)
          or (c.destino_switch_id = new.origem_switch_id and c.destino_porta = new.origem_porta)))
        or (new.destino_patch_panel_id is not null and (
          (c.origem_patch_panel_id = new.destino_patch_panel_id and c.origem_porta = new.destino_porta)
          or (c.destino_patch_panel_id = new.destino_patch_panel_id and c.destino_porta = new.destino_porta)))
        or (new.destino_switch_id is not null and (
          (c.origem_switch_id = new.destino_switch_id and c.origem_porta = new.destino_porta)
          or (c.destino_switch_id = new.destino_switch_id and c.destino_porta = new.destino_porta)))
        or (new.origem_dispositivo_id is not null and (
          c.origem_dispositivo_id = new.origem_dispositivo_id or c.destino_dispositivo_id = new.origem_dispositivo_id))
        or (new.destino_dispositivo_id is not null and (
          c.origem_dispositivo_id = new.destino_dispositivo_id or c.destino_dispositivo_id = new.destino_dispositivo_id))
        or (new.origem_ponto_id is not null and (
          c.origem_ponto_id = new.origem_ponto_id or c.destino_ponto_id = new.origem_ponto_id))
        or (new.destino_ponto_id is not null and (
          c.origem_ponto_id = new.destino_ponto_id or c.destino_ponto_id = new.destino_ponto_id))
        or (new.origem_tipo = 'outro' and (
          (c.origem_tipo = 'outro' and lower(btrim(c.origem_descricao)) = lower(btrim(new.origem_descricao)))
          or (c.destino_tipo = 'outro' and lower(btrim(c.destino_descricao)) = lower(btrim(new.origem_descricao)))
        ))
        or (new.destino_tipo = 'outro' and (
          (c.origem_tipo = 'outro' and lower(btrim(c.origem_descricao)) = lower(btrim(new.destino_descricao)))
          or (c.destino_tipo = 'outro' and lower(btrim(c.destino_descricao)) = lower(btrim(new.destino_descricao)))
        ))
      )
  ) into duplicado;
  if duplicado then
    raise exception 'CABEAMENTO: uma das portas ou extremidades já está associada a outro Patch Cord.'
      using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger trg_validar_extremidades_patch_cord
before insert or update of tipo, origem_tipo, origem_patch_panel_id, origem_switch_id,
  origem_dispositivo_id, origem_ponto_id, origem_descricao, origem_porta,
  destino_tipo, destino_patch_panel_id, destino_switch_id, destino_dispositivo_id,
  destino_ponto_id, destino_descricao, destino_porta
on cabos for each row execute function public.validar_extremidades_patch_cord();

alter table cabos enable row level security;
revoke all on table cabos from anon, authenticated;
revoke all on sequence cabos_id_seq from anon, authenticated;

create table topologia_layout (
  id              boolean primary key default true check (id),
  posicoes        jsonb not null default '{}'::jsonb,
  atualizado_por  uuid references usuarios(id) on delete set null,
  atualizado_em   timestamptz not null default now()
);

create table etiqueta_modelos (
  id              bigint generated always as identity primary key,
  nome            text not null check (char_length(btrim(nome)) between 2 and 80),
  largura_mm      integer not null check (largura_mm between 75 and 194),
  altura_mm       integer not null check (altura_mm between 30 and 281),
  criado_por      uuid references usuarios(id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_por  uuid references usuarios(id) on delete set null,
  atualizado_em   timestamptz not null default now()
);

create unique index idx_etiqueta_modelos_nome_ci
  on etiqueta_modelos (lower(nome));

alter table dispositivos enable row level security;
alter table topologia_layout enable row level security;
alter table etiqueta_modelos enable row level security;
revoke all on table dispositivos from anon, authenticated;
revoke all on table topologia_layout from anon, authenticated;
revoke all on table etiqueta_modelos from anon, authenticated;
revoke all on sequence dispositivos_id_seq from anon, authenticated;
revoke all on sequence etiqueta_modelos_id_seq from anon, authenticated;

create or replace function public.sincronizar_componentes_do_rack()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  atribuir boolean;
begin
  select new.ativo and new.local_id is not null and l.ativo
    into atribuir
    from public.locais l
    where l.id = new.local_id;
  atribuir := coalesce(atribuir, false);

  update public.switches set ativo = atribuir where rack_id = new.id;
  update public.patch_panels set ativo = atribuir where rack_id = new.id;
  update public.pontos_rede
    set local_id = new.local_id, ativo = atribuir
    where switch_id in (select id from public.switches where rack_id = new.id);
  update public.dispositivos
    set local_id = new.local_id, ativo = atribuir
    where ponto_rede_id in (
      select p.id
      from public.pontos_rede p
      join public.switches s on s.id = p.switch_id
      where s.rack_id = new.id
    );
  return new;
end;
$$;

create or replace function public.sincronizar_ativo_por_local()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  local_ativo boolean;
begin
  if tg_op = 'INSERT' or new.local_id is distinct from old.local_id then
    select ativo into local_ativo from public.locais where id = new.local_id;
    new.ativo := coalesce(local_ativo, false);
  end if;
  return new;
end;
$$;

create or replace function public.sincronizar_ativo_por_rack()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  rack_ativo boolean;
begin
  if tg_op = 'INSERT' or new.rack_id is distinct from old.rack_id then
    select ativo into rack_ativo from public.racks where id = new.rack_id;
    new.ativo := coalesce(rack_ativo, false);
  end if;
  return new;
end;
$$;

create trigger trg_sincronizar_componentes_rack
after update of local_id, ativo on public.racks
for each row
when (old.local_id is distinct from new.local_id or old.ativo is distinct from new.ativo)
execute function public.sincronizar_componentes_do_rack();
create trigger trg_sincronizar_ativo_rack_local
before insert or update on public.racks
for each row execute function public.sincronizar_ativo_por_local();
create trigger trg_sincronizar_ativo_switch_rack
before insert or update on public.switches
for each row execute function public.sincronizar_ativo_por_rack();
create trigger trg_sincronizar_ativo_patch_panel_rack
before insert or update on public.patch_panels
for each row execute function public.sincronizar_ativo_por_rack();
create trigger trg_sincronizar_ativo_ponto_local
before insert or update on public.pontos_rede
for each row execute function public.sincronizar_ativo_por_local();
create trigger trg_sincronizar_ativo_dispositivo_local
before insert or update on public.dispositivos
for each row execute function public.sincronizar_ativo_por_local();