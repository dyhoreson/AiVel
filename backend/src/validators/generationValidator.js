const { z } = require("zod");

const generationSchema = z.object({
  quantity: z.coerce.number().refine((value) => [50, 75, 100].includes(value))
});

const aiQuestionSchema = z.object({
  enunciado: z.string().trim().min(1),
  alternativas: z.array(z.object({
    id: z.enum(["A", "B", "C", "D", "E"]),
    texto: z.string().trim().min(1)
  })).length(5),
  resposta_correta: z.enum(["A", "B", "C", "D", "E"]),
  explicacao: z.string().trim().min(1),
  dificuldade: z.enum(["facil", "medio", "dificil"]),
  referencia_conteudo: z.string().trim().optional()
});

const aiResultSchema = z.object({
  titulo_sugerido: z.string().trim().min(1),
  assunto_principal: z.string().trim().min(1),
  questoes: z.array(aiQuestionSchema)
});

module.exports = { generationSchema, aiResultSchema };
