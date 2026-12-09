const { z } = require("zod");

const createChallengeSchema = z.object({
  quiz_id: z.string().uuid(),
  estudante_ids: z.array(z.string().uuid()).min(1).max(200)
    .refine((ids) => new Set(ids).size === ids.length, "Estudantes duplicados")
    .optional(),
  turma_id: z.string().uuid().optional(),
  encerramento_tipo: z.enum(["manual_completar", "manual_bloquear", "prazo"]),
  data_limite: z.string().datetime({ offset: true }).optional()
}).superRefine((data, context) => {
  const hasClass = Boolean(data.turma_id);
  const hasStudents = Boolean(data.estudante_ids?.length);
  if (hasClass === hasStudents) {
    context.addIssue({
      code: "custom",
      path: ["turma_id"],
      message: "Selecione uma turma ou um ou mais estudantes"
    });
  }
  if (data.encerramento_tipo === "prazo" && !data.data_limite) {
    context.addIssue({
      code: "custom",
      path: ["data_limite"],
      message: "Informe a data limite do desafio"
    });
  }
  if (data.encerramento_tipo !== "prazo" && data.data_limite) {
    context.addIssue({
      code: "custom",
      path: ["data_limite"],
      message: "Data limite só pode ser usada no modo por prazo"
    });
  }
});

const challengeIdSchema = z.string().uuid();

module.exports = { createChallengeSchema, challengeIdSchema };
