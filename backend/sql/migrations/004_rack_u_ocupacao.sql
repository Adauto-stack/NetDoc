-- Implementa altura e posição física dos equipamentos nos racks.
-- Posição U é a unidade superior ocupada: posição 20 com altura 2 ocupa U20 e U19.
-- Dados existentes recebem altura 1U e ficam sem posição até serem posicionados.

ALTER TABLE public.racks
  ADD CONSTRAINT racks_tamanho_u_padronizado_check
  CHECK (tamanho_u IN (4, 6, 9, 12, 16, 20, 24, 27, 32, 36, 42, 44, 45, 47, 48))
  NOT VALID;

ALTER TABLE public.switches
  ADD COLUMN IF NOT EXISTS rack_posicao_u integer,
  ADD COLUMN IF NOT EXISTS altura_u integer NOT NULL DEFAULT 1;

ALTER TABLE public.switches
  ADD CONSTRAINT switches_rack_posicao_u_check CHECK (rack_posicao_u IS NULL OR rack_posicao_u >= 1) NOT VALID,
  ADD CONSTRAINT switches_altura_u_check CHECK (altura_u >= 1) NOT VALID;

ALTER TABLE public.patch_panels
  ADD COLUMN IF NOT EXISTS rack_posicao_u integer,
  ADD COLUMN IF NOT EXISTS altura_u integer NOT NULL DEFAULT 1;

ALTER TABLE public.patch_panels
  ADD CONSTRAINT patch_panels_rack_posicao_u_check CHECK (rack_posicao_u IS NULL OR rack_posicao_u >= 1) NOT VALID,
  ADD CONSTRAINT patch_panels_altura_u_check CHECK (altura_u >= 1) NOT VALID;

CREATE OR REPLACE FUNCTION public.validar_ocupacao_u_equipamento()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  total_u integer;
  conflito boolean;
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

  IF NEW.rack_posicao_u > total_u OR NEW.rack_posicao_u - NEW.altura_u + 1 < 1 THEN
    RAISE EXCEPTION 'RACK_U: % ocupa U% até U%, fora da capacidade de %U do rack.',
      NEW.nome, NEW.rack_posicao_u, NEW.rack_posicao_u - NEW.altura_u + 1, total_u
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
    ) INTO conflito;
  ELSE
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
  ) instalados;

  IF fora_da_capacidade IS NOT NULL THEN
    RAISE EXCEPTION 'RACK_U: o novo tamanho de %U deixaria fora da capacidade: %.',
      NEW.tamanho_u, fora_da_capacidade
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validar_ocupacao_u_switch
BEFORE INSERT OR UPDATE OF rack_id, rack_posicao_u, altura_u ON public.switches
FOR EACH ROW EXECUTE FUNCTION public.validar_ocupacao_u_equipamento();

CREATE TRIGGER trg_validar_ocupacao_u_patch_panel
BEFORE INSERT OR UPDATE OF rack_id, rack_posicao_u, altura_u ON public.patch_panels
FOR EACH ROW EXECUTE FUNCTION public.validar_ocupacao_u_equipamento();

CREATE TRIGGER trg_validar_reducao_tamanho_rack
BEFORE UPDATE OF tamanho_u ON public.racks
FOR EACH ROW EXECUTE FUNCTION public.validar_reducao_tamanho_rack();
