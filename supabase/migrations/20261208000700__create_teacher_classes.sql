ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS codigo_aluno VARCHAR(24)
    DEFAULT UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 24));

UPDATE usuarios
SET codigo_aluno = UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 24))
WHERE codigo_aluno IS NULL;

ALTER TABLE usuarios
  ALTER COLUMN codigo_aluno SET DEFAULT
    UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 24)),
  ALTER COLUMN codigo_aluno SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_codigo_aluno
  ON usuarios(codigo_aluno);

CREATE TABLE IF NOT EXISTS turmas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome VARCHAR(100) NOT NULL,
  descricao VARCHAR(500) NOT NULL DEFAULT '',
  token_convite VARCHAR(48) NOT NULL UNIQUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_turmas_professor
  ON turmas(professor_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS turma_participantes (
  turma_id UUID NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
  estudante_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  adicionado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (turma_id, estudante_id)
);

CREATE INDEX IF NOT EXISTS idx_turma_participantes_estudante
  ON turma_participantes(estudante_id, adicionado_em DESC);

ALTER TABLE desafios
  ADD COLUMN IF NOT EXISTS turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_desafios_turma
  ON desafios(turma_id, criado_em DESC)
  WHERE turma_id IS NOT NULL;
