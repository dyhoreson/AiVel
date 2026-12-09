ALTER TABLE quizzes
  DROP CONSTRAINT IF EXISTS quizzes_quantidade_questoes_check;

ALTER TABLE quizzes
  ADD CONSTRAINT quizzes_quantidade_questoes_check
  CHECK (quantidade_questoes IN (20, 50, 75, 100));

ALTER TABLE desafios
  ADD COLUMN IF NOT EXISTS tempo_limite_minutos INTEGER
    CHECK (tempo_limite_minutos BETWEEN 1 AND 1440);

ALTER TABLE desafio_participantes
  ADD COLUMN IF NOT EXISTS status_tempo VARCHAR(30) NOT NULL DEFAULT 'normal'
    CHECK (status_tempo IN ('normal', 'aguardando_liberacao', 'bloqueado', 'liberado'));

ALTER TABLE tentativas
  ADD COLUMN IF NOT EXISTS tempo_esgotado_em TIMESTAMPTZ;

DROP INDEX IF EXISTS idx_tentativas_desafio_estudante;

CREATE INDEX IF NOT EXISTS idx_tentativas_desafio_estudante_recente
  ON tentativas(desafio_id, usuario_id, iniciada_em DESC, id DESC)
  WHERE desafio_id IS NOT NULL;
