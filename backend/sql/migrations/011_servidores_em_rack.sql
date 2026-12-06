ALTER TABLE public.dispositivos
  ADD COLUMN IF NOT EXISTS rack_id bigint REFERENCES public.racks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rack_posicao_u integer,
  ADD COLUMN IF NOT EXISTS altura_u integer NOT NULL DEFAULT 1;

ALTER TABLE public.dispositivos
  ADD CONSTRAINT dispositivos_rack_posicao_u_check
    CHECK (rack_posicao_u IS NULL OR (rack_id IS NOT NULL AND rack_posicao_u >= 1)) NOT VALID,
  ADD CONSTRAINT dispositivos_altura_u_check
    CHECK (altura_u BETWEEN 1 AND 48) NOT VALID,
  ADD CONSTRAINT dispositivos_rack_servidor_check
    CHECK (
      (categoria = 'final' AND tipo = 'Servidor')
      OR (rack_id IS NULL AND rack_posicao_u IS NULL AND altura_u = 1)
    ) NOT VALID;

CREATE INDEX IF NOT EXISTS idx_dispositivos_rack
  ON public.dispositivos (rack_id)
  WHERE rack_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.limpar_posicao_servidor_sem_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.rack_id IS NULL THEN
    NEW.rack_posicao_u := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_limpar_posicao_servidor_sem_rack ON public.dispositivos;
CREATE TRIGGER trg_limpar_posicao_servidor_sem_rack
BEFORE INSERT OR UPDATE OF rack_id ON public.dispositivos
FOR EACH ROW
EXECUTE FUNCTION public.limpar_posicao_servidor_sem_rack();

CREATE OR REPLACE FUNCTION public.validar_ocupacao_u_equipamento()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  total_u integer;
  conflito boolean;
  nome_equipamento text;
BEGIN
  SELECT tamanho_u INTO total_u
  FROM public.racks
  WHERE id = NEW.rack_id
  FOR UPDATE;

  IF total_u IS NULL THEN
    RAISE EXCEPTION 'Rack não encontrado para validar a ocupação em U.'
      USING ERRCODE = '23503';
  END IF;

  IF NEW.altura_u > total_u THEN
    RAISE EXCEPTION 'RACK_U: a altura de %U excede a capacidade de %U do rack.',
      NEW.altura_u, total_u
      USING ERRCODE = '23514';
  END IF;

  IF NEW.rack_posicao_u IS NULL THEN
    RETURN NEW;
  END IF;

  nome_equipamento := COALESCE(to_jsonb(NEW)->>'nome', to_jsonb(NEW)->>'identificacao');

  IF NEW.rack_posicao_u > total_u OR NEW.rack_posicao_u - NEW.altura_u + 1 < 1 THEN
    RAISE EXCEPTION 'RACK_U: % ocupa U% até U%, fora da capacidade de %U do rack.',
      nome_equipamento, NEW.rack_posicao_u, NEW.rack_posicao_u - NEW.altura_u + 1, total_u
      USING ERRCODE = '23514';
  END IF;

  IF TG_TABLE_NAME = 'switches' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.switches s
      WHERE s.rack_id = NEW.rack_id AND s.id <> NEW.id AND s.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= s.rack_posicao_u
        AND s.rack_posicao_u - s.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.patch_panels p
      WHERE p.rack_id = NEW.rack_id AND p.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= p.rack_posicao_u
        AND p.rack_posicao_u - p.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.dispositivos d
      WHERE d.rack_id = NEW.rack_id AND d.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= d.rack_posicao_u
        AND d.rack_posicao_u - d.altura_u + 1 <= NEW.rack_posicao_u
    ) INTO conflito;
  ELSIF TG_TABLE_NAME = 'patch_panels' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.patch_panels p
      WHERE p.rack_id = NEW.rack_id AND p.id <> NEW.id AND p.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= p.rack_posicao_u
        AND p.rack_posicao_u - p.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.switches s
      WHERE s.rack_id = NEW.rack_id AND s.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= s.rack_posicao_u
        AND s.rack_posicao_u - s.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.dispositivos d
      WHERE d.rack_id = NEW.rack_id AND d.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= d.rack_posicao_u
        AND d.rack_posicao_u - d.altura_u + 1 <= NEW.rack_posicao_u
    ) INTO conflito;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.dispositivos d
      WHERE d.rack_id = NEW.rack_id AND d.id <> NEW.id AND d.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= d.rack_posicao_u
        AND d.rack_posicao_u - d.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.switches s
      WHERE s.rack_id = NEW.rack_id AND s.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= s.rack_posicao_u
        AND s.rack_posicao_u - s.altura_u + 1 <= NEW.rack_posicao_u
      UNION ALL
      SELECT 1 FROM public.patch_panels p
      WHERE p.rack_id = NEW.rack_id AND p.rack_posicao_u IS NOT NULL
        AND NEW.rack_posicao_u - NEW.altura_u + 1 <= p.rack_posicao_u
        AND p.rack_posicao_u - p.altura_u + 1 <= NEW.rack_posicao_u
    ) INTO conflito;
  END IF;

  IF conflito THEN
    RAISE EXCEPTION 'RACK_U: a faixa U%–U% já está ocupada por outro equipamento.',
      NEW.rack_posicao_u, NEW.rack_posicao_u - NEW.altura_u + 1
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validar_reducao_tamanho_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  fora_da_capacidade text;
BEGIN
  IF NEW.tamanho_u = OLD.tamanho_u THEN
    RETURN NEW;
  END IF;

  SELECT string_agg(equipamento, ', ') INTO fora_da_capacidade
  FROM (
    SELECT 'Switch ' || nome || ' (' ||
      CASE WHEN rack_posicao_u IS NULL THEN 'sem posição' ELSE 'U' || rack_posicao_u END ||
      ', ' || altura_u || 'U)' AS equipamento
    FROM public.switches
    WHERE rack_id = OLD.id AND (rack_posicao_u > NEW.tamanho_u OR altura_u > NEW.tamanho_u)
    UNION ALL
    SELECT 'Patch panel ' || nome || ' (' ||
      CASE WHEN rack_posicao_u IS NULL THEN 'sem posição' ELSE 'U' || rack_posicao_u END ||
      ', ' || altura_u || 'U)'
    FROM public.patch_panels
    WHERE rack_id = OLD.id AND (rack_posicao_u > NEW.tamanho_u OR altura_u > NEW.tamanho_u)
    UNION ALL
    SELECT 'Servidor ' || identificacao || ' (' ||
      CASE WHEN rack_posicao_u IS NULL THEN 'sem posição' ELSE 'U' || rack_posicao_u END ||
      ', ' || altura_u || 'U)'
    FROM public.dispositivos
    WHERE rack_id = OLD.id AND (rack_posicao_u > NEW.tamanho_u OR altura_u > NEW.tamanho_u)
  ) instalados;

  IF fora_da_capacidade IS NOT NULL THEN
    RAISE EXCEPTION 'RACK_U: o novo tamanho de %U deixaria fora da capacidade: %.',
      NEW.tamanho_u, fora_da_capacidade
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_ocupacao_u_dispositivo ON public.dispositivos;
CREATE TRIGGER trg_validar_ocupacao_u_dispositivo
BEFORE INSERT OR UPDATE OF rack_id, rack_posicao_u, altura_u ON public.dispositivos
FOR EACH ROW
WHEN (NEW.rack_id IS NOT NULL)
EXECUTE FUNCTION public.validar_ocupacao_u_equipamento();
