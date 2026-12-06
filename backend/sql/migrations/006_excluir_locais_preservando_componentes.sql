-- A exclusão remove o local e preserva seus componentes inativos e sem
-- atribuição. Restaurar a exclusão pelo Histórico recupera o local e vínculos.

ALTER TABLE public.racks
  ALTER COLUMN local_id DROP NOT NULL;
ALTER TABLE public.racks
  DROP CONSTRAINT IF EXISTS racks_local_id_fkey;
ALTER TABLE public.racks
  ADD CONSTRAINT racks_local_id_fkey
  FOREIGN KEY (local_id) REFERENCES public.locais(id) ON DELETE SET NULL;

ALTER TABLE public.pontos_rede
  ALTER COLUMN local_id DROP NOT NULL;
ALTER TABLE public.pontos_rede
  DROP CONSTRAINT IF EXISTS pontos_rede_local_id_fkey;
ALTER TABLE public.pontos_rede
  ADD CONSTRAINT pontos_rede_local_id_fkey
  FOREIGN KEY (local_id) REFERENCES public.locais(id) ON DELETE SET NULL;

ALTER TABLE public.dispositivos
  ALTER COLUMN local_id DROP NOT NULL;
ALTER TABLE public.dispositivos
  DROP CONSTRAINT IF EXISTS dispositivos_local_id_fkey;
ALTER TABLE public.dispositivos
  ADD CONSTRAINT dispositivos_local_id_fkey
  FOREIGN KEY (local_id) REFERENCES public.locais(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.sincronizar_componentes_do_rack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  atribuir boolean;
BEGIN
  SELECT NEW.ativo AND NEW.local_id IS NOT NULL AND l.ativo
    INTO atribuir
    FROM public.locais l
    WHERE l.id = NEW.local_id;
  atribuir := COALESCE(atribuir, false);

  UPDATE public.switches SET ativo = atribuir WHERE rack_id = NEW.id;
  UPDATE public.patch_panels SET ativo = atribuir WHERE rack_id = NEW.id;
  UPDATE public.pontos_rede
    SET local_id = NEW.local_id, ativo = atribuir
    WHERE switch_id IN (SELECT id FROM public.switches WHERE rack_id = NEW.id);
  UPDATE public.dispositivos
    SET local_id = NEW.local_id, ativo = atribuir
    WHERE ponto_rede_id IN (Faixa de temperatura	Cenário na escola	Consequência prática
18°C a 27°C	Ideal (Sala climatizada)	Funcionamento estável durante todo o ano letivo sem ruído excessivo.
28°C a 30°C	Aceitável (Ambiente ventilado)	Tolerável para racks escolares com poucos servidores, desde que haja boa circulação de ar.
31°C a 35°C	Inadequada (Alerta)	Risco de travamento do switch principal e queda do Wi-Fi nas salas de aula.
Acima de 35°C	Crítica (Rack fechado no calor)	Desligamento automático do servidor da secretaria ou queima de fontes de switches PoE.
      SELECT p.id
      FROM public.pontos_rede p
      JOIN public.switches s ON s.id = p.switch_id
      WHERE s.rack_id = NEW.id
    );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_desativar_registros_local ON public.locais;
DROP TRIGGER IF EXISTS trg_reativar_registros_rack ON public.racks;
DROP TRIGGER IF EXISTS trg_sincronizar_componentes_rack ON public.racks;
DROP FUNCTION IF EXISTS public.desativar_registros_do_local();
DROP FUNCTION IF EXISTS public.reativar_registros_do_rack();
CREATE TRIGGER trg_sincronizar_componentes_rack
AFTER UPDATE OF local_id, ativo ON public.racks
FOR EACH ROW
WHEN (OLD.local_id IS DISTINCT FROM NEW.local_id OR OLD.ativo IS DISTINCT FROM NEW.ativo)
EXECUTE FUNCTION public.sincronizar_componentes_do_rack();

-- Migra exclusões antigas que foram registradas como desativação, mantendo
-- snapshots suficientes para restaurá-las pelo Histórico.
DO $$
DECLARE
  registro_local record;
  registro_historico record;
  racks_depois jsonb;
  switches_depois jsonb;
  patch_panels_depois jsonb;
  pontos_depois jsonb;
  dispositivos_depois jsonb;
BEGIN
  FOR registro_local IN
    SELECT id, nome FROM public.locais WHERE ativo = false
  LOOP
    SELECT id, antes INTO registro_historico
    FROM public.historico_acoes
    WHERE entidade = 'local'
      AND entidade_id = registro_local.id::text
      AND acao = 'desativar'
      AND desfeito_em IS NULL
      AND antes ? 'local'
    ORDER BY criado_em DESC, id DESC
    LIMIT 1
    FOR UPDATE;

    -- Sem snapshot de histórico não removemos o local legado: preserva-se a
    -- possibilidade de restauração manual, mas a API já o oculta dos seletores.
    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    UPDATE public.racks SET local_id = NULL, ativo = false
    WHERE local_id = registro_local.id;
    UPDATE public.pontos_rede SET local_id = NULL, ativo = false
    WHERE local_id = registro_local.id;
    UPDATE public.dispositivos SET local_id = NULL, ativo = false
    WHERE local_id = registro_local.id;
    DELETE FROM public.locais WHERE id = registro_local.id;

    SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r.id), '[]'::jsonb)
      INTO racks_depois
      FROM public.racks r
      WHERE r.id IN (
        SELECT (items.item->>'id')::bigint
        FROM jsonb_array_elements(COALESCE(registro_historico.antes->'racks', '[]'::jsonb)) AS items(item)
      );
    SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.id), '[]'::jsonb)
      INTO switches_depois
      FROM public.switches s
      WHERE s.id IN (
        SELECT (items.item->>'id')::bigint
        FROM jsonb_array_elements(COALESCE(registro_historico.antes->'switches', '[]'::jsonb)) AS items(item)
      );
    SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY p.id), '[]'::jsonb)
      INTO patch_panels_depois
      FROM public.patch_panels p
      WHERE p.id IN (
        SELECT (items.item->>'id')::bigint
        FROM jsonb_array_elements(COALESCE(registro_historico.antes->'patch_panels', '[]'::jsonb)) AS items(item)
      );
    SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY p.id), '[]'::jsonb)
      INTO pontos_depois
      FROM public.pontos_rede p
      WHERE p.id IN (
        SELECT (items.item->>'id')::bigint
        FROM jsonb_array_elements(COALESCE(registro_historico.antes->'pontos_rede', '[]'::jsonb)) AS items(item)
      );
    SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY d.id), '[]'::jsonb)
      INTO dispositivos_depois
      FROM public.dispositivos d
      WHERE d.id IN (
        SELECT (items.item->>'id')::bigint
        FROM jsonb_array_elements(COALESCE(registro_historico.antes->'dispositivos', '[]'::jsonb)) AS items(item)
      );

    UPDATE public.historico_acoes
    SET acao = 'excluir',
        descricao = 'Excluiu o local ' || registro_local.nome || ' e manteve os componentes inativos e sem atribuição.',
        depois = jsonb_build_object(
          'local', NULL,
          'racks', racks_depois,
          'switches', switches_depois,
          'patch_panels', patch_panels_depois,
          'pontos_rede', pontos_depois,
          'dispositivos', dispositivos_depois
        )
    WHERE id = registro_historico.id;
  END LOOP;
END;
$$;
