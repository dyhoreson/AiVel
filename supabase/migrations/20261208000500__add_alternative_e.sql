ALTER TABLE alternativas
  DROP CONSTRAINT IF EXISTS alternativas_identificador_check;

ALTER TABLE alternativas
  ADD CONSTRAINT alternativas_identificador_check
  CHECK (identificador IN ('A', 'B', 'C', 'D', 'E'));
