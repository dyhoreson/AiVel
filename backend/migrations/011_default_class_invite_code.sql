ALTER TABLE turmas
  ALTER COLUMN codigo_convite SET DEFAULT
    UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 12));
