ALTER TABLE public.historico_acoes
  ADD COLUMN IF NOT EXISTS expira_em timestamptz;

UPDATE public.historico_acoes
SET expira_em = criado_em + interval '14 days'
WHERE expira_em IS NULL;

ALTER TABLE public.historico_acoes
  ALTER COLUMN expira_em SET DEFAULT (now() + interval '14 days'),
  ALTER COLUMN expira_em SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_historico_acoes_expiracao
  ON public.historico_acoes (expira_em);

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
DECLARE
  job_id bigint;
BEGIN
  FOR job_id IN
    SELECT cron.job.jobid
    FROM cron.job
    WHERE cron.job.jobname = 'netdocs-expire-history-actions'
  LOOP
    PERFORM cron.unschedule(job_id);
  END LOOP;

  PERFORM cron.schedule(
    'netdocs-expire-history-actions',
    '20 3 * * *',
    $job$
      DELETE FROM public.historico_acoes
      WHERE expira_em <= now();
    $job$
  );
END;
$$;
