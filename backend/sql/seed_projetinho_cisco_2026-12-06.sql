-- Carga idempotente do inventario de projetinho.cisco.luanaaaa01234.pkt.
-- Execute depois das migrations 013_racks_8u.sql e 014_roteadores_em_rack.sql.
-- Os IPs de gerenciamento dos switches sao demonstrativos.
-- O schema atual nao possui coluna de IP/modelo para dispositivos finais.
-- Comprimentos de cabos nao foram informados; por isso nenhum cabo e criado.
-- Inserts SQL diretos nao geram eventos na aba Historico.

BEGIN;

CREATE TEMP TABLE _nd_seed_locais (
  chave text PRIMARY KEY,
  nome text NOT NULL,
  obrigatorio boolean NOT NULL,
  id bigint
) ON COMMIT DROP;

INSERT INTO _nd_seed_locais (chave, nome, obrigatorio) VALUES
  ('LEI1', 'LEI 1', true),
  ('LEI2', 'LEI 2', true),
  ('HARDWARE', 'Sala de Hardware', true),
  ('CENTRAL', 'Centro de Redes', true),
  ('ADMIN', 'Secretaria', true);

DO $$
DECLARE
  ausentes text;
  ambiguos text;
BEGIN
  SELECT string_agg(s.nome, ', ' ORDER BY s.nome)
    INTO ausentes
  FROM _nd_seed_locais s
  WHERE s.obrigatorio
    AND (SELECT count(*) FROM public.locais l
         WHERE l.ativo AND lower(btrim(l.nome)) = lower(btrim(s.nome))) = 0;

  IF ausentes IS NOT NULL THEN
    RAISE EXCEPTION 'Locais ativos nao encontrados; ajuste os nomes no seed: %', ausentes;
  END IF;

  SELECT string_agg(s.nome, ', ' ORDER BY s.nome)
    INTO ambiguos
  FROM _nd_seed_locais s
  WHERE (SELECT count(*) FROM public.locais l
         WHERE l.ativo AND lower(btrim(l.nome)) = lower(btrim(s.nome))) > 1;

  IF ambiguos IS NOT NULL THEN
    RAISE EXCEPTION 'Ha mais de um local ativo com estes nomes; resolva a ambiguidade: %', ambiguos;
  END IF;
END;
$$;

UPDATE _nd_seed_locais s
SET id = l.id
FROM public.locais l
WHERE l.ativo AND lower(btrim(l.nome)) = lower(btrim(s.nome));

CREATE TEMP TABLE _nd_seed_racks (
  nome text PRIMARY KEY,
  chave_local text NOT NULL,
  tamanho_u integer,
  criar_se_ausente boolean NOT NULL,
  id bigint
) ON COMMIT DROP;

INSERT INTO _nd_seed_racks (nome, chave_local, tamanho_u, criar_se_ausente) VALUES
  ('RACK-LEI1', 'LEI1', 8, true),
  ('RACK-LEI2', 'LEI2', 8, true),
  ('RACK-HARDWARE', 'HARDWARE', 8, true),
  ('RACK-CENTRAL', 'CENTRAL', 24, true);

INSERT INTO public.racks (nome, local_id, tamanho_u)
SELECT r.nome, l.id, r.tamanho_u
FROM _nd_seed_racks r
JOIN _nd_seed_locais l ON l.chave = r.chave_local
WHERE r.criar_se_ausente
ON CONFLICT (nome) DO NOTHING;

UPDATE _nd_seed_racks s
SET id = r.id
FROM public.racks r
JOIN _nd_seed_locais l ON l.id = r.local_id
WHERE r.nome = s.nome
  AND l.chave = s.chave_local
  AND r.ativo
  AND (s.tamanho_u IS NULL OR r.tamanho_u = s.tamanho_u);

DO $$
DECLARE
  invalidos text;
BEGIN
  SELECT string_agg(s.nome, ', ' ORDER BY s.nome)
    INTO invalidos
  FROM _nd_seed_racks s
  WHERE s.id IS NULL;

  IF invalidos IS NOT NULL THEN
    RAISE EXCEPTION
      'Rack ausente, inativo, em outro local ou com tamanho diferente do esperado: %. Confira os locais e tamanhos definidos no seed.',
      invalidos;
  END IF;
END;
$$;

CREATE TEMP TABLE _nd_seed_switches (
  nome text PRIMARY KEY,
  modelo text NOT NULL,
  rack_nome text NOT NULL,
  ip inet NOT NULL,
  uplink text NOT NULL,
  portas_total integer NOT NULL
) ON COMMIT DROP;

INSERT INTO _nd_seed_switches (nome, modelo, rack_nome, ip, uplink, portas_total) VALUES
  ('SW-CORE-01', 'Cisco 3560-24PS', 'RACK-CENTRAL', '192.168.10.1', 'Switch principal da topologia', 26),
  ('SW-ACESSO-01', 'Cisco 2960-24TT', 'RACK-LEI1', '192.168.10.11', 'SW-CORE-01 FastEthernet0/13 <-> GigabitEthernet0/2', 26),
  ('SW-ACESSO-02', 'Cisco 2960-24TT', 'RACK-LEI2', '192.168.10.12', 'SW-CORE-01 FastEthernet0/15 <-> GigabitEthernet0/2', 26),
  ('SW-ACESSO-03', 'Cisco 2960-24TT', 'RACK-HARDWARE', '192.168.10.13', 'SW-CORE-01 FastEthernet0/17 <-> GigabitEthernet0/2', 26);

INSERT INTO public.switches (nome, modelo, rack_id, ip, uplink, portas_total, status)
SELECT s.nome, s.modelo, r.id, s.ip, s.uplink, s.portas_total, 'Online'
FROM _nd_seed_switches s
JOIN _nd_seed_racks r ON r.nome = s.rack_nome
ON CONFLICT (nome) DO NOTHING;

DO $$
DECLARE
  divergentes text;
BEGIN
  SELECT string_agg(s.nome, ', ' ORDER BY s.nome)
    INTO divergentes
  FROM _nd_seed_switches s
  JOIN _nd_seed_racks r ON r.nome = s.rack_nome
  LEFT JOIN public.switches atual ON atual.nome = s.nome
  WHERE atual.id IS NULL
     OR atual.modelo IS DISTINCT FROM s.modelo
     OR atual.rack_id IS DISTINCT FROM r.id
     OR atual.ip IS DISTINCT FROM s.ip
     OR atual.uplink IS DISTINCT FROM s.uplink
     OR atual.portas_total IS DISTINCT FROM s.portas_total
     OR atual.status IS DISTINCT FROM 'Online';

  IF divergentes IS NOT NULL THEN
    RAISE EXCEPTION 'Switches ja existentes com dados diferentes; nenhum registro foi sobrescrito: %', divergentes;
  END IF;
END;
$$;

CREATE TEMP TABLE _nd_seed_patch_panels (
  nome text PRIMARY KEY,
  rack_nome text NOT NULL
) ON COMMIT DROP;

INSERT INTO _nd_seed_patch_panels (nome, rack_nome) VALUES
  ('PP-LEI1-01', 'RACK-LEI1'),
  ('PP-LEI2-01', 'RACK-LEI2'),
  ('PP-HARDWARE-01', 'RACK-HARDWARE'),
  ('PP-CENTRAL-01', 'RACK-CENTRAL');

INSERT INTO public.patch_panels (nome, rack_id, portas_total, categoria)
SELECT p.nome, r.id, 48, 'Cat6'
FROM _nd_seed_patch_panels p
JOIN _nd_seed_racks r ON r.nome = p.rack_nome
ON CONFLICT (nome) DO NOTHING;

DO $$
DECLARE
  divergentes text;
BEGIN
  SELECT string_agg(s.nome, ', ' ORDER BY s.nome)
    INTO divergentes
  FROM _nd_seed_patch_panels s
  JOIN _nd_seed_racks r ON r.nome = s.rack_nome
  LEFT JOIN public.patch_panels atual ON atual.nome = s.nome
  WHERE atual.id IS NULL
     OR atual.rack_id IS DISTINCT FROM r.id
     OR atual.portas_total IS DISTINCT FROM 48
     OR atual.categoria IS DISTINCT FROM 'Cat6';

  IF divergentes IS NOT NULL THEN
    RAISE EXCEPTION 'Patch Panels ja existentes com dados diferentes; nenhum registro foi sobrescrito: %', divergentes;
  END IF;
END;
$$;

CREATE TEMP TABLE _nd_seed_points ON COMMIT DROP AS
WITH grupos (prefixo, chave_local, patch_panel, switch_nome, quantidade, portas_comutadas) AS (
  VALUES
    ('LEI1', 'LEI1', 'PP-LEI1-01', 'SW-ACESSO-01', 12, 11),
    ('LEI2', 'LEI2', 'PP-LEI2-01', 'SW-ACESSO-02', 16, 16),
    ('HARDWARE', 'HARDWARE', 'PP-HARDWARE-01', 'SW-ACESSO-03', 16, 16),
    ('CENTRAL', 'CENTRAL', 'PP-CENTRAL-01', 'SW-CORE-01', 12, 6)
),
pc_por_ponto (nome_ponto, identificacao) AS (
  VALUES
    ('LEI1-P001', 'PC54'), ('LEI1-P002', 'PC44'), ('LEI1-P003', 'PC55'),
    ('LEI1-P004', 'PC46'), ('LEI1-P005', 'PC47'), ('LEI1-P006', 'PC45'),
    ('LEI1-P007', 'PC59'), ('LEI1-P008', 'PC60'), ('LEI1-P009', 'PC52'),
    ('LEI1-P010', 'PC48'), ('LEI1-P011', 'PC49'),
    ('LEI2-P001', 'PC11'), ('LEI2-P002', 'PC12'), ('LEI2-P003', 'PC10'),
    ('LEI2-P004', 'PC19'), ('LEI2-P005', 'PC22'), ('LEI2-P006', 'PC14'),
    ('LEI2-P007', 'PC5'), ('LEI2-P008', 'PC6'), ('LEI2-P009', 'PC2'),
    ('LEI2-P010', 'PC3'), ('LEI2-P011', 'PC16'), ('LEI2-P012', 'PC15'),
    ('LEI2-P013', 'PC17'), ('LEI2-P014', 'PC21'), ('LEI2-P015', 'PC4'),
    ('LEI2-P016', 'PC20'),
    ('HARDWARE-P001', 'PC34'), ('HARDWARE-P002', 'PC35'),
    ('HARDWARE-P003', 'PC31'), ('HARDWARE-P004', 'PC36'),
    ('HARDWARE-P005', 'PC37'), ('HARDWARE-P006', 'PC28'),
    ('HARDWARE-P007', 'PC38'), ('HARDWARE-P008', 'PC27'),
    ('HARDWARE-P009', 'PC39'), ('HARDWARE-P010', 'PC26'),
    ('HARDWARE-P011', 'PC40'), ('HARDWARE-P012', 'PC66'),
    ('HARDWARE-P013', 'PC25'), ('HARDWARE-P014', 'PC24'),
    ('HARDWARE-P015', 'PC23'), ('HARDWARE-P016', 'PC41'),
    ('CENTRAL-P001', 'PC65'), ('CENTRAL-P002', 'PC64'),
    ('CENTRAL-P003', 'PC63'), ('CENTRAL-P004', 'PC62'),
    ('CENTRAL-P005', 'PC1'), ('CENTRAL-P006', 'PC0'),
    ('CENTRAL-P009', 'PC61')
),
numerados AS (
  SELECT
    g.prefixo || '-P' || lpad(n.numero::text, 3, '0') AS nome,
    g.chave_local,
    CASE WHEN n.numero <= g.portas_comutadas THEN g.patch_panel END AS patch_panel,
    CASE WHEN n.numero <= g.portas_comutadas THEN g.switch_nome END AS switch_nome,
    CASE WHEN n.numero <= g.portas_comutadas THEN n.numero END AS porta_pp,
    CASE
      WHEN g.prefixo = 'CENTRAL' AND n.numero BETWEEN 1 AND 6 THEN
        CASE n.numero WHEN 1 THEN 3 WHEN 2 THEN 2 WHEN 3 THEN 4
          WHEN 4 THEN 5 WHEN 5 THEN 6 WHEN 6 THEN 7 END
      WHEN g.prefixo <> 'CENTRAL' AND n.numero <= g.portas_comutadas THEN n.numero
    END AS porta_sw
  FROM grupos g
  CROSS JOIN LATERAL generate_series(1, g.quantidade) AS n(numero)
)
SELECT
  n.nome,
  n.chave_local,
  n.patch_panel,
  n.porta_pp,
  n.switch_nome,
  n.porta_sw,
  p.identificacao AS pc,
  CASE WHEN p.identificacao IS NULL THEN 'Reservado' ELSE 'Ativo' END AS status
FROM numerados n
LEFT JOIN pc_por_ponto p ON p.nome_ponto = n.nome;

DO $$
BEGIN
  IF (SELECT count(*) FROM _nd_seed_points) <> 56
     OR (SELECT count(*) FROM _nd_seed_points WHERE pc IS NOT NULL) <> 50
     OR (SELECT count(*) FROM _nd_seed_points WHERE patch_panel IS NOT NULL) <> 49
     OR (SELECT count(*) FROM _nd_seed_points WHERE switch_nome IS NOT NULL) <> 49 THEN
    RAISE EXCEPTION 'A contagem dos pontos ou conexoes difere do arquivo Packet Tracer; seed cancelado.';
  END IF;
END;
$$;

INSERT INTO public.pontos_rede (
  nome, local_id, patch_panel_id, porta_pp, switch_id, porta_sw, categoria, status
)
SELECT
  p.nome,
  l.id,
  pp.id,
  p.porta_pp,
  s.id,
  p.porta_sw,
  'Cat6',
  p.status
FROM _nd_seed_points p
JOIN _nd_seed_locais l ON l.chave = p.chave_local
LEFT JOIN public.patch_panels pp ON pp.nome = p.patch_panel
LEFT JOIN public.switches s ON s.nome = p.switch_nome
ON CONFLICT (nome) DO NOTHING;

DO $$
DECLARE
  divergentes text;
BEGIN
  SELECT string_agg(p.nome, ', ' ORDER BY p.nome)
    INTO divergentes
  FROM _nd_seed_points s
  JOIN _nd_seed_locais l ON l.chave = s.chave_local
  LEFT JOIN public.patch_panels pp ON pp.nome = s.patch_panel
  LEFT JOIN public.switches sw ON sw.nome = s.switch_nome
  LEFT JOIN public.pontos_rede p ON p.nome = s.nome
  WHERE p.id IS NULL
     OR p.local_id IS DISTINCT FROM l.id
     OR p.patch_panel_id IS DISTINCT FROM pp.id
     OR p.porta_pp IS DISTINCT FROM s.porta_pp
     OR p.switch_id IS DISTINCT FROM sw.id
     OR p.porta_sw IS DISTINCT FROM s.porta_sw
     OR p.categoria IS DISTINCT FROM 'Cat6'
     OR p.status IS DISTINCT FROM s.status;

  IF divergentes IS NOT NULL THEN
    RAISE EXCEPTION 'Pontos ja existentes com relacionamentos diferentes; nenhum registro foi sobrescrito: %', divergentes;
  END IF;
END;
$$;

CREATE TEMP TABLE _nd_seed_devices (
  identificacao text PRIMARY KEY,
  categoria text NOT NULL,
  tipo text NOT NULL,
  chave_local text,
  rack_nome text,
  ponto_nome text,
  status text NOT NULL DEFAULT 'Ativo'
) ON COMMIT DROP;

INSERT INTO _nd_seed_devices (identificacao, categoria, tipo, chave_local, rack_nome) VALUES
  ('SRV-01', 'final', 'Servidor', 'CENTRAL', 'RACK-CENTRAL'),
  ('RTR-01', 'rede', 'Roteador', 'CENTRAL', 'RACK-CENTRAL'),
  ('AP-01', 'rede', 'Access Point', 'LEI1', NULL),
  ('AP-02', 'rede', 'Access Point', 'HARDWARE', NULL),
  ('AP-03', 'rede', 'Access Point', 'ADMIN', NULL),
  ('AP-04', 'rede', 'Access Point', 'LEI2', NULL);

INSERT INTO _nd_seed_devices (identificacao, categoria, tipo, chave_local, ponto_nome)
SELECT p.pc, 'final', 'Computador', p.chave_local, p.nome
FROM _nd_seed_points p
WHERE p.pc IS NOT NULL;

INSERT INTO public.dispositivos (
  identificacao, categoria, tipo, local_id, rack_id, ponto_rede_id, status
)
SELECT
  d.identificacao,
  d.categoria,
  d.tipo,
  l.id,
  r.id,
  p.id,
  d.status
FROM _nd_seed_devices d
LEFT JOIN _nd_seed_locais l ON l.chave = d.chave_local
LEFT JOIN _nd_seed_racks r ON r.nome = d.rack_nome
LEFT JOIN public.pontos_rede p ON p.nome = d.ponto_nome
ON CONFLICT (identificacao) DO NOTHING;

DO $$
DECLARE
  divergentes text;
BEGIN
  SELECT string_agg(d.identificacao, ', ' ORDER BY d.identificacao)
    INTO divergentes
  FROM _nd_seed_devices s
  LEFT JOIN _nd_seed_locais l ON l.chave = s.chave_local
  LEFT JOIN _nd_seed_racks r ON r.nome = s.rack_nome
  LEFT JOIN public.pontos_rede p ON p.nome = s.ponto_nome
  LEFT JOIN public.dispositivos d ON d.identificacao = s.identificacao
  WHERE d.id IS NULL
     OR d.categoria IS DISTINCT FROM s.categoria
     OR d.tipo IS DISTINCT FROM s.tipo
     OR d.local_id IS DISTINCT FROM l.id
     OR d.rack_id IS DISTINCT FROM r.id
     OR d.ponto_rede_id IS DISTINCT FROM p.id
     OR d.status IS DISTINCT FROM s.status;

  IF divergentes IS NOT NULL THEN
    RAISE EXCEPTION 'Dispositivos ja existentes com dados diferentes; nenhum registro foi sobrescrito: %', divergentes;
  END IF;
END;
$$;

COMMIT;
