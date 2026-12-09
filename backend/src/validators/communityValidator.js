const { z } = require("zod");

const publishSchema = z.object({
  confirmacao_direitos: z.literal(true),
  descricao: z.string().trim().max(500).optional(),
  categoria: z.string().trim().min(2).max(80).optional(),
  nivel: z.enum(["basico", "intermediario", "avancado"]).optional()
});

const searchSchema = z.object({
  busca: z.string().trim().max(100).optional(),
  categoria: z.string().trim().max(80).optional(),
  nivel: z.enum(["basico", "intermediario", "avancado"]).optional()
});

const reportSchema = z.object({
  motivo: z.string().trim().min(10).max(500)
});

module.exports = { publishSchema, searchSchema, reportSchema };
