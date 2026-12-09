const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createClassSchema,
  studentCodeSchema,
  inviteTokenSchema
} = require("../src/validators/classValidator");

test("valida e normaliza nome e descrição de turma", () => {
  const result = createClassSchema.safeParse({
    nome: "  Matemática - 8º ano ",
    descricao: "  Conteúdo de frações e proporções. "
  });

  assert.equal(result.success, true);
  assert.equal(result.data.nome, "Matemática - 8º ano");
  assert.equal(result.data.descricao, "Conteúdo de frações e proporções.");
});

test("valida o código público do estudante", () => {
  const result = studentCodeSchema.safeParse({ codigo_aluno: "abcdef012345abcdef012345" });

  assert.equal(result.success, true);
  assert.equal(result.data.codigo_aluno, "ABCDEF012345ABCDEF012345");
  assert.equal(studentCodeSchema.safeParse({ codigo_aluno: "aluno-123" }).success, false);
});

test("aceita apenas tokens de convite hexadecimais completos", () => {
  assert.equal(inviteTokenSchema.safeParse("a".repeat(48)).success, true);
  assert.equal(inviteTokenSchema.safeParse("a".repeat(47)).success, false);
  assert.equal(inviteTokenSchema.safeParse("z".repeat(48)).success, false);
});
