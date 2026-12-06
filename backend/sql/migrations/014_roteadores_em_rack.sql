-- Permite instalar roteadores em racks e validar sua ocupacao em U.
-- O rack continua opcional para roteadores; os registros existentes nao mudam.

ALTER TABLE public.dispositivos
  DROP CONSTRAINT IF EXISTS dispositivos_rack_servidor_check;

ALTER TABLE public.dispositivos
  ADD CONSTRAINT dispositivos_rack_servidor_check
  CHECK (
    (categoria = 'final' AND tipo = 'Servidor')
    OR (categoria = 'rede' AND tipo = 'Roteador' AND rack_id IS NOT NULL)
    OR (rack_id IS NULL AND rack_posicao_u IS NULL AND altura_u = 1)
  );
