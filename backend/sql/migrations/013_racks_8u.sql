-- Inclui racks de 8U na lista de tamanhos padronizados.
-- O schema inicial e migrations anteriores podem ter criado os dois checks.

ALTER TABLE public.racks
  DROP CONSTRAINT IF EXISTS racks_tamanho_u_check,
  DROP CONSTRAINT IF EXISTS racks_tamanho_u_padronizado_check;

ALTER TABLE public.racks
  ADD CONSTRAINT racks_tamanho_u_padronizado_check
  CHECK (tamanho_u IN (4, 6, 8, 9, 12, 16, 20, 24, 27, 32, 36, 42, 44, 45, 47, 48));
