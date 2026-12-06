ALTER TABLE public.pontos_rede
  ALTER COLUMN patch_panel_id DROP NOT NULL,
  ALTER COLUMN porta_pp DROP NOT NULL,
  ALTER COLUMN switch_id DROP NOT NULL,
  ALTER COLUMN porta_sw DROP NOT NULL;

ALTER TABLE public.pontos_rede
  ADD CONSTRAINT pontos_patch_panel_porta_pareados
    CHECK ((patch_panel_id IS NULL) = (porta_pp IS NULL)),
  ADD CONSTRAINT pontos_switch_porta_pareados
    CHECK ((switch_id IS NULL) = (porta_sw IS NULL));

CREATE OR REPLACE FUNCTION public.validar_portas_ponto()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  total_pp integer;
  total_sw integer;
BEGIN
  IF NEW.patch_panel_id IS NOT NULL THEN
    SELECT portas_total INTO total_pp FROM public.patch_panels WHERE id = NEW.patch_panel_id;
    IF total_pp IS NULL OR NEW.porta_pp > total_pp THEN
      RAISE EXCEPTION 'A porta % não existe no patch panel selecionado.', NEW.porta_pp
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW.switch_id IS NOT NULL THEN
    SELECT portas_total INTO total_sw FROM public.switches WHERE id = NEW.switch_id;
    IF total_sw IS NULL OR NEW.porta_sw > total_sw THEN
      RAISE EXCEPTION 'A porta % não existe no switch selecionado.', NEW.porta_sw
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TABLE public.cabos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo text NOT NULL UNIQUE CHECK (char_length(btrim(codigo)) BETWEEN 1 AND 80),
  tipo text NOT NULL CHECK (tipo IN ('horizontal', 'backbone', 'patch_cord')),
  comprimento_m numeric(8,2) NOT NULL CHECK (comprimento_m > 0),
  status text NOT NULL DEFAULT 'Ativo'
    CHECK (status IN ('Ativo', 'Inativo', 'Defeito', 'Reservado')),

  local_origem_id bigint REFERENCES public.locais(id) ON DELETE RESTRICT,
  rack_origem_id bigint REFERENCES public.racks(id) ON DELETE RESTRICT,
  rack_destino_id bigint REFERENCES public.racks(id) ON DELETE RESTRICT,
  rack_id bigint REFERENCES public.racks(id) ON DELETE RESTRICT,
  patch_panel_id bigint REFERENCES public.patch_panels(id) ON DELETE RESTRICT,
  porta_patch_panel integer CHECK (porta_patch_panel IS NULL OR porta_patch_panel > 0),
  ponto_rede_id bigint REFERENCES public.pontos_rede(id) ON DELETE RESTRICT,

  meio text CHECK (meio IS NULL OR meio IN ('cobre', 'fibra_optica')),
  categoria text CHECK (categoria IS NULL OR categoria IN ('Cat5e', 'Cat6', 'Cat6A')),
  tipo_fibra text CHECK (tipo_fibra IS NULL OR tipo_fibra IN ('OM1', 'OM2', 'OM3', 'OM4', 'OM5', 'OS1', 'OS2')),
  quantidade_fibras integer CHECK (quantidade_fibras IS NULL OR quantidade_fibras > 0),
  terminacao_origem text,
  terminacao_destino text,

  origem_tipo text CHECK (origem_tipo IS NULL OR origem_tipo IN ('patch_panel', 'switch', 'dispositivo', 'ponto', 'outro')),
  origem_patch_panel_id bigint REFERENCES public.patch_panels(id) ON DELETE RESTRICT,
  origem_switch_id bigint REFERENCES public.switches(id) ON DELETE RESTRICT,
  origem_dispositivo_id bigint REFERENCES public.dispositivos(id) ON DELETE RESTRICT,
  origem_ponto_id bigint REFERENCES public.pontos_rede(id) ON DELETE RESTRICT,
  origem_descricao text,
  origem_porta integer CHECK (origem_porta IS NULL OR origem_porta > 0),

  destino_tipo text CHECK (destino_tipo IS NULL OR destino_tipo IN ('patch_panel', 'switch', 'dispositivo', 'ponto', 'outro')),
  destino_patch_panel_id bigint REFERENCES public.patch_panels(id) ON DELETE RESTRICT,
  destino_switch_id bigint REFERENCES public.switches(id) ON DELETE RESTRICT,
  destino_dispositivo_id bigint REFERENCES public.dispositivos(id) ON DELETE RESTRICT,
  destino_ponto_id bigint REFERENCES public.pontos_rede(id) ON DELETE RESTRICT,
  destino_descricao text,
  destino_porta integer CHECK (destino_porta IS NULL OR destino_porta > 0),

  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT cabos_campos_por_tipo_check CHECK (
    (
      tipo = 'horizontal'
      AND local_origem_id IS NOT NULL AND rack_destino_id IS NOT NULL
      AND patch_panel_id IS NOT NULL AND porta_patch_panel IS NOT NULL
      AND categoria IS NOT NULL AND meio IS NULL AND tipo_fibra IS NULL
      AND quantidade_fibras IS NULL AND rack_origem_id IS NULL AND rack_id IS NULL
      AND terminacao_origem IS NULL AND terminacao_destino IS NULL
      AND origem_tipo IS NULL AND destino_tipo IS NULL
      AND origem_patch_panel_id IS NULL AND origem_switch_id IS NULL
      AND origem_dispositivo_id IS NULL AND origem_ponto_id IS NULL AND origem_descricao IS NULL AND origem_porta IS NULL
      AND destino_patch_panel_id IS NULL AND destino_switch_id IS NULL
      AND destino_dispositivo_id IS NULL AND destino_ponto_id IS NULL AND destino_descricao IS NULL AND destino_porta IS NULL
    )
    OR
    (
      tipo = 'backbone'
      AND rack_origem_id IS NOT NULL AND rack_destino_id IS NOT NULL
      AND rack_origem_id <> rack_destino_id AND meio IS NOT NULL
      AND terminacao_origem IS NOT NULL AND terminacao_destino IS NOT NULL
      AND char_length(btrim(terminacao_origem)) > 0
      AND char_length(btrim(terminacao_destino)) > 0
      AND local_origem_id IS NULL AND patch_panel_id IS NULL
      AND porta_patch_panel IS NULL AND ponto_rede_id IS NULL AND rack_id IS NULL
      AND origem_tipo IS NULL AND destino_tipo IS NULL
      AND origem_patch_panel_id IS NULL AND origem_switch_id IS NULL
      AND origem_dispositivo_id IS NULL AND origem_ponto_id IS NULL AND origem_descricao IS NULL AND origem_porta IS NULL
      AND destino_patch_panel_id IS NULL AND destino_switch_id IS NULL
      AND destino_dispositivo_id IS NULL AND destino_ponto_id IS NULL AND destino_descricao IS NULL AND destino_porta IS NULL
      AND (
        (meio = 'cobre' AND categoria IS NOT NULL AND tipo_fibra IS NULL AND quantidade_fibras IS NULL)
        OR
        (meio = 'fibra_optica' AND categoria IS NULL AND tipo_fibra IS NOT NULL AND quantidade_fibras IS NOT NULL)
      )
    )
    OR
    (
      tipo = 'patch_cord'
      AND meio IS NOT NULL AND rack_origem_id IS NULL AND rack_destino_id IS NULL
      AND local_origem_id IS NULL AND patch_panel_id IS NULL
      AND porta_patch_panel IS NULL AND ponto_rede_id IS NULL
      AND terminacao_origem IS NULL AND terminacao_destino IS NULL
      AND (
        (meio = 'cobre' AND categoria IS NOT NULL AND tipo_fibra IS NULL AND quantidade_fibras IS NULL)
        OR
        (meio = 'fibra_optica' AND categoria IS NULL AND tipo_fibra IS NOT NULL AND quantidade_fibras IS NULL)
      )
      AND origem_tipo IS NOT NULL AND destino_tipo IS NOT NULL
    )
  ),
  CONSTRAINT cabos_extremidade_origem_check CHECK (
    tipo <> 'patch_cord'
    OR (
      (origem_tipo = 'patch_panel' AND origem_patch_panel_id IS NOT NULL
        AND origem_switch_id IS NULL AND origem_dispositivo_id IS NULL AND origem_ponto_id IS NULL
        AND origem_descricao IS NULL AND origem_porta IS NOT NULL)
      OR (origem_tipo = 'switch' AND origem_switch_id IS NOT NULL
        AND origem_patch_panel_id IS NULL AND origem_dispositivo_id IS NULL AND origem_ponto_id IS NULL
        AND origem_descricao IS NULL AND origem_porta IS NOT NULL)
      OR (origem_tipo = 'dispositivo' AND origem_dispositivo_id IS NOT NULL
        AND origem_patch_panel_id IS NULL AND origem_switch_id IS NULL AND origem_ponto_id IS NULL
        AND origem_descricao IS NULL AND origem_porta IS NULL)
      OR (origem_tipo = 'ponto' AND origem_ponto_id IS NOT NULL
        AND origem_patch_panel_id IS NULL AND origem_switch_id IS NULL AND origem_dispositivo_id IS NULL
        AND origem_descricao IS NULL AND origem_porta IS NULL)
      OR (origem_tipo = 'outro' AND origem_descricao IS NOT NULL AND char_length(btrim(origem_descricao)) > 0
        AND origem_patch_panel_id IS NULL AND origem_switch_id IS NULL AND origem_dispositivo_id IS NULL
        AND origem_ponto_id IS NULL AND origem_porta IS NULL)
    )
  ),
  CONSTRAINT cabos_extremidade_destino_check CHECK (
    tipo <> 'patch_cord'
    OR (
      (destino_tipo = 'patch_panel' AND destino_patch_panel_id IS NOT NULL
        AND destino_switch_id IS NULL AND destino_dispositivo_id IS NULL AND destino_ponto_id IS NULL
        AND destino_descricao IS NULL AND destino_porta IS NOT NULL)
      OR (destino_tipo = 'switch' AND destino_switch_id IS NOT NULL
        AND destino_patch_panel_id IS NULL AND destino_dispositivo_id IS NULL AND destino_ponto_id IS NULL
        AND destino_descricao IS NULL AND destino_porta IS NOT NULL)
      OR (destino_tipo = 'dispositivo' AND destino_dispositivo_id IS NOT NULL
        AND destino_patch_panel_id IS NULL AND destino_switch_id IS NULL AND destino_ponto_id IS NULL
        AND destino_descricao IS NULL AND destino_porta IS NULL)
      OR (destino_tipo = 'ponto' AND destino_ponto_id IS NOT NULL
        AND destino_patch_panel_id IS NULL AND destino_switch_id IS NULL AND destino_dispositivo_id IS NULL
        AND destino_descricao IS NULL AND destino_porta IS NULL)
      OR (destino_tipo = 'outro' AND destino_descricao IS NOT NULL AND char_length(btrim(destino_descricao)) > 0
        AND destino_patch_panel_id IS NULL AND destino_switch_id IS NULL AND destino_dispositivo_id IS NULL
        AND destino_ponto_id IS NULL AND destino_porta IS NULL)
    )
  )
);

CREATE UNIQUE INDEX idx_cabos_horizontal_ponto_unico
  ON public.cabos (ponto_rede_id)
  WHERE tipo = 'horizontal' AND ponto_rede_id IS NOT NULL;
CREATE UNIQUE INDEX idx_cabos_horizontal_porta_pp_unica
  ON public.cabos (patch_panel_id, porta_patch_panel)
  WHERE tipo = 'horizontal';
CREATE INDEX idx_cabos_tipo_status ON public.cabos (tipo, status);
CREATE INDEX idx_cabos_local_origem ON public.cabos (local_origem_id)
  WHERE local_origem_id IS NOT NULL;
CREATE INDEX idx_cabos_racks ON public.cabos (rack_origem_id, rack_destino_id);
CREATE INDEX idx_cabos_rack ON public.cabos (rack_id) WHERE rack_id IS NOT NULL;
CREATE INDEX idx_cabos_patchcord_extremidades ON public.cabos (
  origem_patch_panel_id, origem_switch_id, destino_patch_panel_id, destino_switch_id
) WHERE tipo = 'patch_cord';

CREATE OR REPLACE FUNCTION public.validar_extremidades_patch_cord()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  portas integer;
  duplicado boolean;
BEGIN
  IF NEW.tipo <> 'patch_cord' THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(631201, 1);

  IF NEW.origem_patch_panel_id IS NOT NULL THEN
    SELECT portas_total INTO portas FROM public.patch_panels
    WHERE id = NEW.origem_patch_panel_id AND ativo;
    IF portas IS NULL THEN
      RAISE EXCEPTION 'CABEAMENTO: Patch Panel de origem inexistente ou inativo.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.origem_porta > portas THEN
      RAISE EXCEPTION 'CABEAMENTO: a porta de origem excede a quantidade de portas do Patch Panel.'
        USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.origem_switch_id IS NOT NULL THEN
    SELECT portas_total INTO portas FROM public.switches
    WHERE id = NEW.origem_switch_id AND ativo;
    IF portas IS NULL THEN
      RAISE EXCEPTION 'CABEAMENTO: Switch de origem inexistente ou inativo.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.origem_porta > portas THEN
      RAISE EXCEPTION 'CABEAMENTO: a porta de origem excede a quantidade de portas do Switch.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW.destino_patch_panel_id IS NOT NULL THEN
    SELECT portas_total INTO portas FROM public.patch_panels
    WHERE id = NEW.destino_patch_panel_id AND ativo;
    IF portas IS NULL THEN
      RAISE EXCEPTION 'CABEAMENTO: Patch Panel de destino inexistente ou inativo.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.destino_porta > portas THEN
      RAISE EXCEPTION 'CABEAMENTO: a porta de destino excede a quantidade de portas do Patch Panel.'
        USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.destino_switch_id IS NOT NULL THEN
    SELECT portas_total INTO portas FROM public.switches
    WHERE id = NEW.destino_switch_id AND ativo;
    IF portas IS NULL THEN
      RAISE EXCEPTION 'CABEAMENTO: Switch de destino inexistente ou inativo.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.destino_porta > portas THEN
      RAISE EXCEPTION 'CABEAMENTO: a porta de destino excede a quantidade de portas do Switch.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF (NEW.origem_patch_panel_id IS NOT NULL AND NEW.origem_patch_panel_id = NEW.destino_patch_panel_id AND NEW.origem_porta = NEW.destino_porta)
    OR (NEW.origem_switch_id IS NOT NULL AND NEW.origem_switch_id = NEW.destino_switch_id AND NEW.origem_porta = NEW.destino_porta)
    OR (NEW.origem_dispositivo_id IS NOT NULL AND NEW.origem_dispositivo_id = NEW.destino_dispositivo_id)
    OR (NEW.origem_ponto_id IS NOT NULL AND NEW.origem_ponto_id = NEW.destino_ponto_id)
    OR (NEW.origem_tipo = 'outro' AND NEW.origem_descricao = NEW.destino_descricao) THEN
    RAISE EXCEPTION 'CABEAMENTO: origem e destino não podem ser a mesma extremidade.'
      USING ERRCODE = '23514';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.cabos c
    WHERE c.tipo = 'patch_cord' AND c.id <> COALESCE(NEW.id, 0)
      AND (
        (NEW.origem_patch_panel_id IS NOT NULL AND (
          (c.origem_patch_panel_id = NEW.origem_patch_panel_id AND c.origem_porta = NEW.origem_porta)
          OR (c.destino_patch_panel_id = NEW.origem_patch_panel_id AND c.destino_porta = NEW.origem_porta)
        ))
        OR (NEW.origem_switch_id IS NOT NULL AND (
          (c.origem_switch_id = NEW.origem_switch_id AND c.origem_porta = NEW.origem_porta)
          OR (c.destino_switch_id = NEW.origem_switch_id AND c.destino_porta = NEW.origem_porta)
        ))
        OR (NEW.destino_patch_panel_id IS NOT NULL AND (
          (c.origem_patch_panel_id = NEW.destino_patch_panel_id AND c.origem_porta = NEW.destino_porta)
          OR (c.destino_patch_panel_id = NEW.destino_patch_panel_id AND c.destino_porta = NEW.destino_porta)
        ))
        OR (NEW.destino_switch_id IS NOT NULL AND (
          (c.origem_switch_id = NEW.destino_switch_id AND c.origem_porta = NEW.destino_porta)
          OR (c.destino_switch_id = NEW.destino_switch_id AND c.destino_porta = NEW.destino_porta)
        ))
        OR (NEW.origem_dispositivo_id IS NOT NULL AND (
          c.origem_dispositivo_id = NEW.origem_dispositivo_id OR c.destino_dispositivo_id = NEW.origem_dispositivo_id
        ))
        OR (NEW.destino_dispositivo_id IS NOT NULL AND (
          c.origem_dispositivo_id = NEW.destino_dispositivo_id OR c.destino_dispositivo_id = NEW.destino_dispositivo_id
        ))
        OR (NEW.origem_ponto_id IS NOT NULL AND (
          c.origem_ponto_id = NEW.origem_ponto_id OR c.destino_ponto_id = NEW.origem_ponto_id
        ))
        OR (NEW.destino_ponto_id IS NOT NULL AND (
          c.origem_ponto_id = NEW.destino_ponto_id OR c.destino_ponto_id = NEW.destino_ponto_id
        ))
        OR (NEW.origem_tipo = 'outro' AND (
          (c.origem_tipo = 'outro' AND lower(btrim(c.origem_descricao)) = lower(btrim(NEW.origem_descricao)))
          OR (c.destino_tipo = 'outro' AND lower(btrim(c.destino_descricao)) = lower(btrim(NEW.origem_descricao)))
        ))
        OR (NEW.destino_tipo = 'outro' AND (
          (c.origem_tipo = 'outro' AND lower(btrim(c.origem_descricao)) = lower(btrim(NEW.destino_descricao)))
          OR (c.destino_tipo = 'outro' AND lower(btrim(c.destino_descricao)) = lower(btrim(NEW.destino_descricao)))
        ))
      )
  ) INTO duplicado;

  IF duplicado THEN
    RAISE EXCEPTION 'CABEAMENTO: uma das portas ou extremidades já está associada a outro Patch Cord.'
      USING ERRCODE = '23505';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validar_extremidades_patch_cord
BEFORE INSERT OR UPDATE OF tipo, origem_tipo, origem_patch_panel_id, origem_switch_id,
  origem_dispositivo_id, origem_ponto_id, origem_descricao, origem_porta,
  destino_tipo, destino_patch_panel_id, destino_switch_id, destino_dispositivo_id,
  destino_ponto_id, destino_descricao, destino_porta
ON public.cabos
FOR EACH ROW EXECUTE FUNCTION public.validar_extremidades_patch_cord();

ALTER TABLE public.cabos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cabos FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.cabos_id_seq FROM anon, authenticated;

ALTER TABLE public.historico_acoes
  DROP CONSTRAINT IF EXISTS historico_acoes_entidade_check;
ALTER TABLE public.historico_acoes
  ADD CONSTRAINT historico_acoes_entidade_check CHECK (entidade IN (
    'local', 'rack', 'switch', 'patch_panel', 'ponto_rede',
    'dispositivo', 'teste', 'topologia', 'etiqueta_modelo', 'cabeamento'
  ));
