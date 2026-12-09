CREATE TABLE IF NOT EXISTS quizzes_salvos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  salvo_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (usuario_id, quiz_id)
);

CREATE TABLE IF NOT EXISTS denuncias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  motivo VARCHAR(500) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'em_analise', 'removida', 'rejeitada')),
  criada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (usuario_id, quiz_id)
);

ALTER TABLE quizzes
  ADD COLUMN IF NOT EXISTS publicado_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_quizzes_publicacao
  ON quizzes(publico, publicado_em DESC);
CREATE INDEX IF NOT EXISTS idx_quizzes_categoria_nivel
  ON quizzes(categoria, nivel);
CREATE INDEX IF NOT EXISTS idx_quizzes_salvos_usuario
  ON quizzes_salvos(usuario_id, salvo_em DESC);
CREATE INDEX IF NOT EXISTS idx_denuncias_status
  ON denuncias(status, criada_em DESC);
