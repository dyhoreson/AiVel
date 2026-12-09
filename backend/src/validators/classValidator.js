const { z } = require("zod");

const createClassSchema = z.object({
  nome: z.string().trim().min(2).max(100),
  descricao: z.string().trim().min(3).max(500)
});

const studentCodeSchema = z.object({
  codigo_aluno: z.string().trim().length(24)
    .transform((value) => value.toUpperCase())
    .pipe(z.string().regex(/^[A-F0-9]{24}$/))
});

const classIdSchema = z.string().uuid();
const studentIdSchema = z.string().uuid();
const inviteTokenSchema = z.string().length(48).regex(/^[a-fA-F0-9]{48}$/)
  .transform((value) => value.toLowerCase());

module.exports = {
  createClassSchema,
  studentCodeSchema,
  classIdSchema,
  studentIdSchema,
  inviteTokenSchema
};
