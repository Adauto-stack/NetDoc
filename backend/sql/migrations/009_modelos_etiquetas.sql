CREATE TABLE IF NOT EXISTS public.etiqueta_modelos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 80),
  largura_mm integer NOT NULL CHECK (largura_mm BETWEEN 75 AND 194),
  altura_mm integer NOT NULL CHECK (altura_mm BETWEEN 30 AND 281),
  criado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_etiqueta_modelos_nome_ci
  ON public.etiqueta_modelos (lower(nome));

ALTER TABLE public.etiqueta_modelos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.etiqueta_modelos FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.etiqueta_modelos_id_seq FROM anon, authenticated;

ALTER TABLE public.historico_acoes
  DROP CONSTRAINT IF EXISTS historico_acoes_entidade_check;
ALTER TABLE public.historico_acoes
  ADD CONSTRAINT historico_acoes_entidade_check CHECK (entidade IN (
    'local', 'rack', 'switch', 'patch_panel', 'ponto_rede',
    'dispositivo', 'teste', 'topologia', 'etiqueta_modelo'
  ));
