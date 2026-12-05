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
