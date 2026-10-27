CREATE TABLE IF NOT EXISTS public.relatorios_versoes (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tipo          text NOT NULL CHECK (tipo IN (
    'inventario-pontos',
    'laudos-certificacao',
    'mapa-portas-switches',
    'memorial-descritivo'
  )),
  titulo        text NOT NULL,
  observacao    text,
  nome_arquivo  text NOT NULL,
  mime_type     text NOT NULL,
  conteudo      bytea NOT NULL,
  gerado_por    uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  criado_em     timestamptz NOT NULL DEFAULT now(),
  expira_em     timestamptz
);

CREATE INDEX IF NOT EXISTS idx_relatorios_versoes_tipo_data
  ON public.relatorios_versoes (tipo, criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_relatorios_versoes_expiracao
  ON public.relatorios_versoes (expira_em)
  WHERE expira_em IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.relatorios_salvos (
  versao_id  bigint NOT NULL REFERENCES public.relatorios_versoes(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  salvo_em   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (versao_id, usuario_id)
);

ALTER TABLE public.relatorios_versoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relatorios_salvos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.relatorios_versoes FROM anon, authenticated;
REVOKE ALL ON TABLE public.relatorios_salvos FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.relatorios_versoes_id_seq FROM anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'netdocs-expire-report-versions',
  '15 3 * * *',
  $job$
    DELETE FROM public.relatorios_versoes AS versao
    WHERE versao.expira_em <= now()
      AND NOT EXISTS (
        SELECT 1
        FROM public.relatorios_salvos AS salvo
        WHERE salvo.versao_id = versao.id
      );
  $job$
);
