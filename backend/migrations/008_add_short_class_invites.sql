ALTER TABLE turmas
  ADD COLUMN IF NOT EXISTS codigo_convite VARCHAR(12);

UPDATE turmas
SET codigo_convite = UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 12))
WHERE codigo_convite IS NULL;

ALTER TABLE turmas
  ALTER COLUMN codigo_convite SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_turmas_codigo_convite
  ON turmas(codigo_convite);
