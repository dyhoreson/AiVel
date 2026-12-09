const test = require("node:test");
const assert = require("node:assert/strict");

const {
  registerSchema,
  loginSchema,
  profileSchema,
  joinTeacherSchema
} = require("../src/validators/authValidator");

test("aceita cadastro válido e normaliza e-mail", () => {
  const result = registerSchema.safeParse({
    nome: "Maria Silva",
    email: "  Maria@Exemplo.com ",
    senha: "Aivel123"
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, "maria@exemplo.com");
  assert.equal(result.data.tipo_usuario, "estudante");
});

test("aceita cadastro como professor", () => {
  const result = registerSchema.safeParse({
    nome: "Maria Silva",
    email: "maria@exemplo.com",
    senha: "Aivel123",
    tipo_usuario: "professor"
  });

  assert.equal(result.success, true);
  assert.equal(result.data.tipo_usuario, "professor");
});

test("rejeita senha sem todos os requisitos", () => {
  const result = registerSchema.safeParse({
    nome: "Maria Silva",
    email: "maria@exemplo.com",
    senha: "aivel123"
  });

  assert.equal(result.success, false);
});

test("rejeita login sem e-mail válido", () => {
  const result = loginSchema.safeParse({
    email: "email-invalido",
    senha: "Aivel123"
  });

  assert.equal(result.success, false);
});

test("rejeita nome de perfil muito curto", () => {
  const result = profileSchema.safeParse({ nome: "A" });

  assert.equal(result.success, false);
});

test("normaliza código de convite e rejeita formato inválido", () => {
  const valid = joinTeacherSchema.safeParse({ codigo_convite: "a1b2c3d4e5f6a1b2c3d4e5f6" });
  const invalid = joinTeacherSchema.safeParse({ codigo_convite: "codigo-curto" });

  assert.equal(valid.success, true);
  assert.equal(valid.data.codigo_convite, "A1B2C3D4E5F6A1B2C3D4E5F6");
  assert.equal(invalid.success, false);
});
