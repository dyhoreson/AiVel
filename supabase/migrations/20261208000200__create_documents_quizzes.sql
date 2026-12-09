CREATE TABLE IF NOT EXISTS documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome_original VARCHAR(255) NOT NULL,
  tipo_mime VARCHAR(120) NOT NULL,
  tamanho_bytes INTEGER NOT NULL CHECK (tamanho_bytes >= 0),
  caminho_arquivo VARCHAR(500),
  status_processamento VARCHAR(30) NOT NULL DEFAULT 'processando'
    CHECK (status_processamento IN ('processando', 'concluido', 'erro')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_criador_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  documento_id UUID REFERENCES documentos(id) ON DELETE SET NULL,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  categoria VARCHAR(80),
  nivel VARCHAR(30),
  quantidade_questoes INTEGER NOT NULL CHECK (quantidade_questoes IN (50, 75, 100)),
  publico BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'rascunho'
    CHECK (status IN ('rascunho', 'pronto', 'erro')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  enunciado TEXT NOT NULL,
  explicacao TEXT NOT NULL,
  referencia_conteudo TEXT,
  dificuldade VARCHAR(30) NOT NULL CHECK (dificuldade IN ('facil', 'medio', 'dificil')),
  ordem_original INTEGER NOT NULL CHECK (ordem_original >= 1),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (quiz_id, ordem_original)
);

CREATE TABLE IF NOT EXISTS alternativas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questao_id UUID NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  identificador VARCHAR(1) NOT NULL CHECK (identificador IN ('A', 'B', 'C', 'D')),
  correta BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (questao_id, identificador),
  UNIQUE (questao_id, texto)
);

CREATE INDEX IF NOT EXISTS idx_documentos_usuario ON documentos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_usuario ON quizzes(usuario_criador_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_publico ON quizzes(publico);
CREATE INDEX IF NOT EXISTS idx_questoes_quiz ON questoes(quiz_id);
