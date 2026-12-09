const { z } = require("zod");

const registerSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255).transform((email) => email.toLowerCase()),
  tipo_usuario: z.enum(["estudante", "professor"]).default("estudante"),
  senha: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Z]/, "A senha deve conter uma letra maiúscula")
    .regex(/[a-z]/, "A senha deve conter uma letra minúscula")
    .regex(/[0-9]/, "A senha deve conter um número")
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255).transform((email) => email.toLowerCase()),
  senha: z.string().min(1).max(72)
});

const profileSchema = z.object({
  nome: z.string().trim().min(2).max(120)
});

const joinTeacherSchema = z.object({
  codigo_convite: z.string().trim().length(24).transform((value) => value.toUpperCase())
    .pipe(z.string().regex(/^[A-F0-9]{24}$/))
});

module.exports = { registerSchema, loginSchema, profileSchema, joinTeacherSchema };
