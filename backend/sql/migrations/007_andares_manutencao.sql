-- Renomeia os blocos para andares e adiciona o fluxo de manutenção.
-- Aplicar após as migrations 005 e 006.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'locais' AND column_name = 'bloco'
  ) THEN
    ALTER TABLE public.locais
      DROP CONSTRAINT IF EXISTS locais_nome_bloco_unico;
    ALTER TABLE public.locais
      RENAME COLUMN bloco TO andar;

    UPDATE public.locais
    SET andar = CASE
      WHEN upper(btrim(andar)) IN ('B', 'BLOCO B') THEN 'Andar 2'
      ELSE 'Andar 1'
    END;
  END IF;
END;
$$;

ALTER TABLE public.locais
  DROP CONSTRAINT IF EXISTS locais_andar_check;
ALTER TABLE public.locais
  ADD CONSTRAINT locais_andar_check CHECK (andar IN ('Andar 1', 'Andar 2'));

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.locais
    GROUP BY nome, andar
    HAVING count(*) > 1
  ) THEN
    RAISE NOTICE 'Há locais com o mesmo nome no mesmo andar. A API continuará validando novos cadastros; a constraint única não foi criada para preservar os registros existentes.';
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.locais'::regclass
      AND conname = 'locais_nome_andar_unico'
  ) THEN
    ALTER TABLE public.locais
      ADD CONSTRAINT locais_nome_andar_unico UNIQUE (nome, andar);
  END IF;
END;
$$;

-- Mantém restauráveis os snapshots de locais já gravados com a coluna bloco.
UPDATE public.historico_acoes
SET antes = (antes - 'bloco'::text) || jsonb_build_object('andar', antes->'bloco'::text)
WHERE entidade = 'local' AND antes ? 'bloco'::text;
UPDATE public.historico_acoes
SET depois = (depois - 'bloco'::text) || jsonb_build_object('andar', depois->'bloco'::text)
WHERE entidade = 'local' AND depois ? 'bloco'::text;
UPDATE public.historico_acoes
SET antes = jsonb_set(
  antes,
  '{local}'::text[],
  ((antes->'local'::text) - 'bloco'::text)
    || jsonb_build_object('andar', (antes->'local'::text)->'bloco'::text)
)
WHERE entidade = 'local'
  AND jsonb_typeof(antes->'local'::text) = 'object'
  AND antes->'local'::text ? 'bloco'::text;
UPDATE public.historico_acoes
SET depois = jsonb_set(
  depois,
  '{local}'::text[],
  ((depois->'local'::text) - 'bloco'::text)
    || jsonb_build_object('andar', (depois->'local'::text)->'bloco'::text)
)
WHERE entidade = 'local'
  AND jsonb_typeof(depois->'local'::text) = 'object'
  AND depois->'local'::text ? 'bloco'::text;

CREATE TABLE IF NOT EXISTS public.manutencao_codigo_contadores (
  prefixo text PRIMARY KEY,
  ultimo_numero bigint NOT NULL CHECK (ultimo_numero > 0)
);

CREATE TABLE IF NOT EXISTS public.manutencao_ocorrencias (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo text NOT NULL UNIQUE,
  tipo_alvo text NOT NULL CHECK (tipo_alvo IN ('rack', 'switch', 'patch_panel', 'dispositivo', 'ponto_rede')),
  alvo_id text NOT NULL,
  alvo_nome text NOT NULL,
  local_id bigint REFERENCES public.locais(id) ON DELETE SET NULL,
  local_nome text NOT NULL,
  andar text CHECK (andar IS NULL OR andar IN ('Andar 1', 'Andar 2')),
  motivo_codigo text NOT NULL,
  motivo text NOT NULL,
  outro_motivo text,
  descricao text NOT NULL,
  prioridade text NOT NULL CHECK (prioridade IN ('alta', 'media', 'baixa')),
  classificacao text NOT NULL CHECK (classificacao IN ('manutencao', 'risco', 'emergencia')),
  status text NOT NULL DEFAULT 'ocorrencia'
    CHECK (status IN ('ocorrencia', 'em_andamento', 'resolvido')),
  origem text NOT NULL DEFAULT 'manual' CHECK (origem IN ('manual', 'temperatura')),
  criado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  criado_por_nome text NOT NULL,
  criado_por_cargo text NOT NULL CHECK (criado_por_cargo IN ('administrador', 'gerente', 'sistema')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  responsavel_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  responsavel_nome text,
  inicio_em timestamptz,
  resolvido_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  resolvido_por_nome text,
  solucao text,
  resolvido_em timestamptz,
  CONSTRAINT manutencao_transicao_valida CHECK (
    (status = 'ocorrencia' AND responsavel_id IS NULL AND inicio_em IS NULL
      AND solucao IS NULL AND resolvido_em IS NULL)
    OR (status = 'em_andamento' AND responsavel_nome IS NOT NULL AND inicio_em IS NOT NULL
      AND solucao IS NULL AND resolvido_em IS NULL)
    OR (status = 'resolvido' AND responsavel_nome IS NOT NULL AND inicio_em IS NOT NULL
      AND length(btrim(solucao)) > 0 AND resolvido_em IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_manutencao_ocorrencias_status_data
  ON public.manutencao_ocorrencias (status, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_manutencao_ocorrencias_alvo
  ON public.manutencao_ocorrencias (tipo_alvo, alvo_id, criado_em DESC);

ALTER TABLE public.manutencao_codigo_contadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manutencao_ocorrencias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.manutencao_codigo_contadores FROM anon, authenticated;
REVOKE ALL ON TABLE public.manutencao_ocorrencias FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.manutencao_ocorrencias_id_seq FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.proximo_codigo_manutencao(prefixo text)
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  numero bigint;
BEGIN
  IF prefixo !~ '^[A-Z0-9-]{1,80}$' THEN
    RAISE EXCEPTION 'Prefixo de ocorrência inválido.';
  END IF;

  INSERT INTO public.manutencao_codigo_contadores (prefixo, ultimo_numero)
  VALUES (prefixo, 1)
  ON CONFLICT ON CONSTRAINT manutencao_codigo_contadores_pkey DO UPDATE
    SET ultimo_numero = public.manutencao_codigo_contadores.ultimo_numero + 1
  RETURNING ultimo_numero INTO numero;

  RETURN prefixo || CASE WHEN numero < 100 THEN lpad(numero::text, 2, '0') ELSE numero::text END;
END;
$$;

CREATE OR REPLACE FUNCTION public.registrar_risco_temperatura_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  local_nome text;
  local_andar text;
  local_chave bigint;
  ocorrencia_id bigint;
  nivel text;
  prioridade_atual text;
BEGIN
  IF NEW.temperatura IS NULL OR NEW.temperatura < 31 OR NOT NEW.ativo THEN
    RETURN NEW;
  END IF;

  nivel := CASE WHEN NEW.temperatura > 35 THEN 'emergencia' ELSE 'risco' END;
  prioridade_atual := CASE WHEN NEW.temperatura > 35 THEN 'alta' ELSE 'media' END;

  IF TG_OP = 'UPDATE' AND OLD.ativo AND OLD.temperatura >= 31 THEN
    UPDATE public.manutencao_ocorrencias
    SET classificacao = nivel,
        prioridade = prioridade_atual,
        descricao = format('Temperatura do rack em %s °C.', NEW.temperatura)
    WHERE tipo_alvo = 'rack' AND alvo_id = NEW.id::text
      AND origem = 'temperatura' AND motivo_codigo = 'TEMP'
      AND status <> 'resolvido'
    RETURNING id INTO ocorrencia_id;
    RETURN NEW;
  END IF;

  SELECT id INTO ocorrencia_id
  FROM public.manutencao_ocorrencias
  WHERE tipo_alvo = 'rack' AND alvo_id = NEW.id::text
    AND origem = 'temperatura' AND motivo_codigo = 'TEMP'
    AND status <> 'resolvido'
  ORDER BY id DESC
  LIMIT 1
  FOR UPDATE;

  IF ocorrencia_id IS NOT NULL THEN
    UPDATE public.manutencao_ocorrencias
    SET classificacao = nivel,
        prioridade = prioridade_atual,
        descricao = format('Temperatura do rack em %s °C.', NEW.temperatura)
    WHERE id = ocorrencia_id;
    RETURN NEW;
  END IF;

  SELECT l.id, l.nome, l.andar
  INTO local_chave, local_nome, local_andar
  FROM public.locais l
  WHERE l.id = NEW.local_id AND l.ativo = true;

  INSERT INTO public.manutencao_ocorrencias (
    codigo, tipo_alvo, alvo_id, alvo_nome, local_id, local_nome, andar,
    motivo_codigo, motivo, descricao, prioridade, classificacao, origem,
    criado_por_nome, criado_por_cargo
  )
  VALUES (
    public.proximo_codigo_manutencao('RACK-TEMP'),
    'rack', NEW.id::text, NEW.nome, local_chave,
    COALESCE(local_nome, 'Não Atribuído'), local_andar,
    'TEMP', 'Temperatura elevada',
    format('Temperatura do rack em %s °C.', NEW.temperatura),
    prioridade_atual, nivel, 'temperatura', 'Sistema', 'sistema'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_risco_temperatura_rack ON public.racks;
CREATE TRIGGER trg_risco_temperatura_rack
AFTER INSERT OR UPDATE OF temperatura, ativo ON public.racks
FOR EACH ROW
WHEN (NEW.ativo AND NEW.temperatura >= 31)
EXECUTE FUNCTION public.registrar_risco_temperatura_rack();

-- Registra os racks já fora da faixa normal quando a migration é aplicada.
INSERT INTO public.manutencao_ocorrencias (
  codigo, tipo_alvo, alvo_id, alvo_nome, local_id, local_nome, andar,
  motivo_codigo, motivo, descricao, prioridade, classificacao, origem,
  criado_por_nome, criado_por_cargo
)
SELECT
  public.proximo_codigo_manutencao('RACK-TEMP'),
  'rack', r.id::text, r.nome, l.id, COALESCE(l.nome, 'Não Atribuído'), l.andar,
  'TEMP', 'Temperatura elevada',
  format('Temperatura do rack em %s °C.', r.temperatura),
  CASE WHEN r.temperatura > 35 THEN 'alta' ELSE 'media' END,
  CASE WHEN r.temperatura > 35 THEN 'emergencia' ELSE 'risco' END,
  'temperatura', 'Sistema', 'sistema'
FROM public.racks r
LEFT JOIN public.locais l ON l.id = r.local_id AND l.ativo = true
WHERE r.ativo = true AND r.temperatura >= 31
  AND NOT EXISTS (
    SELECT 1 FROM public.manutencao_ocorrencias m
    WHERE m.tipo_alvo = 'rack' AND m.alvo_id = r.id::text
      AND m.origem = 'temperatura' AND m.motivo_codigo = 'TEMP'
  );
