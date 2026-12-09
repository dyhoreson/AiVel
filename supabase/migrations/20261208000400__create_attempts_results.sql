CREATE TABLE IF NOT EXISTS tentativas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  nota NUMERIC(5,2) NOT NULL CHECK (nota >= 0 AND nota <= 100),
  total_questoes INTEGER NOT NULL CHECK (total_questoes >= 0),
  total_acertos INTEGER NOT NULL CHECK (total_acertos >= 0),
  total_erros INTEGER NOT NULL CHECK (total_erros >= 0),
  ordem_questoes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ordem_alternativas JSONB NOT NULL DEFAULT '{}'::jsonb,
  iniciada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finalizada_em TIMESTAMPTZ,
  duracao_segundos INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS respostas_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tentativa_id UUID NOT NULL REFERENCES tentativas(id) ON DELETE CASCADE,
  questao_id UUID NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
  alternativa_id UUID NOT NULL REFERENCES alternativas(id) ON DELETE CASCADE,
  correta BOOLEAN NOT NULL,
  respondida_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tentativa_id, questao_id)
);

CREATE TABLE IF NOT EXISTS sessoes_estudo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tentativa_id UUID REFERENCES tentativas(id) ON DELETE SET NULL,
  inicio_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fim_em TIMESTAMPTZ,
  duracao_segundos INTEGER NOT NULL DEFAULT 0,
  ultima_atividade_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tentativas_usuario
  ON tentativas(usuario_id, finalizada_em DESC);
CREATE INDEX IF NOT EXISTS idx_tentativas_quiz
  ON tentativas(quiz_id);
CREATE INDEX IF NOT EXISTS idx_respostas_tentativa
  ON respostas_usuario(tentativa_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_usuario
  ON sessoes_estudo(usuario_id, ultima_atividade_em DESC);
