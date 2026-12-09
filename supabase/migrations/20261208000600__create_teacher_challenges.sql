ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS tipo_usuario VARCHAR(20) NOT NULL DEFAULT 'estudante',
  ADD COLUMN IF NOT EXISTS codigo_convite VARCHAR(24);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'usuarios_tipo_usuario_check'
      AND conrelid = 'usuarios'::regclass
  ) THEN
    ALTER TABLE usuarios
      ADD CONSTRAINT usuarios_tipo_usuario_check
      CHECK (tipo_usuario IN ('estudante', 'professor'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'usuarios_codigo_convite_role_check'
      AND conrelid = 'usuarios'::regclass
  ) THEN
    ALTER TABLE usuarios
      ADD CONSTRAINT usuarios_codigo_convite_role_check
      CHECK (
        (tipo_usuario = 'professor' AND codigo_convite IS NOT NULL)
        OR (tipo_usuario = 'estudante' AND codigo_convite IS NULL)
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_codigo_convite
  ON usuarios(codigo_convite)
  WHERE codigo_convite IS NOT NULL;

CREATE OR REPLACE FUNCTION impedir_troca_codigo_convite()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.codigo_convite IS NOT NULL
     AND NEW.codigo_convite IS DISTINCT FROM OLD.codigo_convite THEN
    RAISE EXCEPTION 'O código de convite não pode ser alterado'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_codigo_convite_imutavel ON usuarios;
CREATE TRIGGER trigger_codigo_convite_imutavel
  BEFORE UPDATE OF codigo_convite ON usuarios
  FOR EACH ROW
  EXECUTE FUNCTION impedir_troca_codigo_convite();

CREATE TABLE IF NOT EXISTS professores_estudantes (
  professor_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  estudante_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vinculado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (professor_id, estudante_id),
  CHECK (professor_id <> estudante_id)
);

CREATE INDEX IF NOT EXISTS idx_professores_estudantes_estudante
  ON professores_estudantes(estudante_id, vinculado_em DESC);

CREATE TABLE IF NOT EXISTS desafios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'aberto'
    CHECK (status IN ('aberto', 'encerrado')),
  encerramento_tipo VARCHAR(30) NOT NULL
    CHECK (encerramento_tipo IN ('manual_completar', 'manual_bloquear', 'prazo')),
  data_limite TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  encerrado_em TIMESTAMPTZ,
  CHECK (
    (encerramento_tipo = 'prazo' AND data_limite IS NOT NULL)
    OR (encerramento_tipo <> 'prazo' AND data_limite IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_desafios_professor_status
  ON desafios(professor_id, status, criado_em DESC);

CREATE TABLE IF NOT EXISTS desafio_participantes (
  desafio_id UUID NOT NULL REFERENCES desafios(id) ON DELETE CASCADE,
  estudante_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  atribuido_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (desafio_id, estudante_id)
);

CREATE INDEX IF NOT EXISTS idx_desafio_participantes_estudante
  ON desafio_participantes(estudante_id, atribuido_em DESC);

ALTER TABLE tentativas
  ADD COLUMN IF NOT EXISTS desafio_id UUID REFERENCES desafios(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_tentativas_desafio_estudante
  ON tentativas(desafio_id, usuario_id)
  WHERE desafio_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tentativas_desafio
  ON tentativas(desafio_id, iniciada_em DESC)
  WHERE desafio_id IS NOT NULL;
