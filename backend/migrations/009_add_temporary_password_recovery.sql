ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS senha_temporaria_expira_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS senha_recuperacao_solicitada_em TIMESTAMPTZ;
