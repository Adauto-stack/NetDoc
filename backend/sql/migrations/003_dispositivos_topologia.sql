-- Novos cadastros de dispositivos e persistência do layout visual da topologia.
-- Endereçamento, leases, reservas e exclusões DHCP dependem da escolha futura
-- de um servidor DHCP e não são configurados nem simulados por esta migration.

CREATE TABLE IF NOT EXISTS public.dispositivos (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  identificacao   text NOT NULL UNIQUE,
  categoria       text NOT NULL CHECK (categoria IN ('final', 'rede')),
  tipo            text NOT NULL,
  local_id        bigint NOT NULL REFERENCES public.locais(id) ON DELETE RESTRICT,
  ponto_rede_id   bigint REFERENCES public.pontos_rede(id) ON DELETE SET NULL,
  status          text NOT NULL DEFAULT 'Ativo'
                  CHECK (status IN ('Ativo', 'Inativo', 'Manutenção')),
  criado_em       timestamptz NOT NULL DEFAULT now(),
  atualizado_em   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dispositivos_tipo_categoria_check CHECK (
    (categoria = 'final' AND tipo IN ('Computador', 'Impressora', 'Servidor', 'Outro'))
    OR (categoria = 'rede' AND tipo IN ('Access Point', 'Roteador', 'Outro'))
  )
);

CREATE INDEX IF NOT EXISTS idx_dispositivos_local
  ON public.dispositivos (local_id);
CREATE INDEX IF NOT EXISTS idx_dispositivos_ponto_rede
  ON public.dispositivos (ponto_rede_id)
  WHERE ponto_rede_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.topologia_layout (
  id              boolean PRIMARY KEY DEFAULT true CHECK (id),
  posicoes        jsonb NOT NULL DEFAULT '{}'::jsonb,
  atualizado_por  uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dispositivos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topologia_layout ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.dispositivos FROM anon, authenticated;
REVOKE ALL ON TABLE public.topologia_layout FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.dispositivos_id_seq FROM anon, authenticated;
