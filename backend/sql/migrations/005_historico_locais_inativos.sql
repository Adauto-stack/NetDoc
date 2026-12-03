-- Histórico de ações administrativas com desfazer, mais desativação segura
-- dos registros associados quando um local é removido.

ALTER TABLE public.locais ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.racks ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.switches ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.patch_panels ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.pontos_rede ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.dispositivos ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.historico_acoes (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entidade        text NOT NULL CHECK (entidade IN (
    'local', 'rack', 'switch', 'patch_panel', 'ponto_rede',
    'dispositivo', 'teste', 'topologia'
  )),
  entidade_id     text NOT NULL,
  acao            text NOT NULL CHECK (acao IN ('criar', 'editar', 'excluir', 'desativar', 'layout')),
  descricao       text NOT NULL,
  antes           jsonb,
  depois          jsonb,
  usuario_id      uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  usuario_nome    text NOT NULL,
  usuario_cargo   text NOT NULL CHECK (usuario_cargo IN ('administrador', 'gerente')),
  criado_em       timestamptz NOT NULL DEFAULT now(),
  desfeito_em     timestamptz,
  desfeito_por    uuid REFERENCES public.usuarios(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_historico_acoes_criado_em
  ON public.historico_acoes (criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_historico_acoes_entidade
  ON public.historico_acoes (entidade, entidade_id, criado_em DESC);

CREATE OR REPLACE FUNCTION public.desativar_registros_do_local()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF OLD.ativo AND NOT NEW.ativo THEN
    UPDATE public.racks SET ativo = false WHERE local_id = NEW.id;
    UPDATE public.switches s SET ativo = false
      FROM public.racks r WHERE s.rack_id = r.id AND r.local_id = NEW.id;
    UPDATE public.patch_panels p SET ativo = false
      FROM public.racks r WHERE p.rack_id = r.id AND r.local_id = NEW.id;
    UPDATE public.pontos_rede SET ativo = false WHERE local_id = NEW.id;
    UPDATE public.dispositivos SET ativo = false WHERE local_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.reativar_registros_do_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT OLD.ativo AND NEW.ativo THEN
    UPDATE public.switches SET ativo = true WHERE rack_id = NEW.id;
    UPDATE public.patch_panels SET ativo = true WHERE rack_id = NEW.id;
    UPDATE public.pontos_rede SET ativo = true
      WHERE local_id = NEW.local_id AND switch_id IN (
        SELECT id FROM public.switches WHERE rack_id = NEW.id AND ativo
      );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sincronizar_ativo_por_local()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  local_ativo boolean;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.local_id IS DISTINCT FROM OLD.local_id THEN
    SELECT ativo INTO local_ativo FROM public.locais WHERE id = NEW.local_id;
    NEW.ativo := COALESCE(local_ativo, false);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sincronizar_ativo_por_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  rack_ativo boolean;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.rack_id IS DISTINCT FROM OLD.rack_id THEN
    SELECT ativo INTO rack_ativo FROM public.racks WHERE id = NEW.rack_id;
    NEW.ativo := COALESCE(rack_ativo, false);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_desativar_registros_local ON public.locais;
CREATE TRIGGER trg_desativar_registros_local
AFTER UPDATE OF ativo ON public.locais
FOR EACH ROW EXECUTE FUNCTION public.desativar_registros_do_local();

DROP TRIGGER IF EXISTS trg_reativar_registros_rack ON public.racks;
CREATE TRIGGER trg_reativar_registros_rack
AFTER UPDATE ON public.racks
FOR EACH ROW
WHEN (NOT OLD.ativo AND NEW.ativo)
EXECUTE FUNCTION public.reativar_registros_do_rack();

DROP TRIGGER IF EXISTS trg_sincronizar_ativo_rack_local ON public.racks;
CREATE TRIGGER trg_sincronizar_ativo_rack_local
BEFORE INSERT OR UPDATE ON public.racks
FOR EACH ROW EXECUTE FUNCTION public.sincronizar_ativo_por_local();

DROP TRIGGER IF EXISTS trg_sincronizar_ativo_switch_rack ON public.switches;
CREATE TRIGGER trg_sincronizar_ativo_switch_rack
BEFORE INSERT OR UPDATE ON public.switches
FOR EACH ROW EXECUTE FUNCTION public.sincronizar_ativo_por_rack();

DROP TRIGGER IF EXISTS trg_sincronizar_ativo_patch_panel_rack ON public.patch_panels;
CREATE TRIGGER trg_sincronizar_ativo_patch_panel_rack
BEFORE INSERT OR UPDATE ON public.patch_panels
FOR EACH ROW EXECUTE FUNCTION public.sincronizar_ativo_por_rack();

DROP TRIGGER IF EXISTS trg_sincronizar_ativo_ponto_local ON public.pontos_rede;
CREATE TRIGGER trg_sincronizar_ativo_ponto_local
BEFORE INSERT OR UPDATE ON public.pontos_rede
FOR EACH ROW EXECUTE FUNCTION public.sincronizar_ativo_por_local();

DROP TRIGGER IF EXISTS trg_sincronizar_ativo_dispositivo_local ON public.dispositivos;
CREATE TRIGGER trg_sincronizar_ativo_dispositivo_local
BEFORE INSERT OR UPDATE ON public.dispositivos
FOR EACH ROW EXECUTE FUNCTION public.sincronizar_ativo_por_local();

ALTER TABLE public.historico_acoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.historico_acoes FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.historico_acoes_id_seq FROM anon, authenticated;
