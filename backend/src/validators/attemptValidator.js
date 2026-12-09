const { z } = require("zod");

const startAttemptSchema = z.object({
  embaralhar_alternativas: z.boolean().optional().default(false)
});

const submitAttemptSchema = z.object({
  respostas: z.array(z.object({
    questao_id: z.string().uuid(),
    alternativa_id: z.string().uuid()
  })).min(1).max(100)
});

const saveAttemptSchema = z.object({
  respostas: z.array(z.object({
    questao_id: z.string().uuid(),
    alternativa_id: z.string().uuid()
  })).min(1).max(100)
});

module.exports = { startAttemptSchema, submitAttemptSchema, saveAttemptSchema };
