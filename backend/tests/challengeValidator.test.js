const test = require("node:test");
const assert = require("node:assert/strict");

const { createChallengeSchema } = require("../src/validators/challengeValidator");
const { calculateProgress } = require("../src/services/challengeService");

const quizId = "58f138cf-1f4c-4e1c-ae9d-c66f0d5d3bb2";
const studentId = "f020a47e-b6f1-4f40-bf9a-e3f31a07d2cb";
const classId = "2e9c2a9c-10e8-4960-9c2c-0f4822f3a5b4";

test("aceita desafio manual com participantes únicos", () => {
  const result = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "manual_completar"
  });

  assert.equal(result.success, true);
});

test("aceita desafio direcionado a uma turma sem IDs individuais", () => {
  const result = createChallengeSchema.safeParse({
    quiz_id: quizId,
    turma_id: classId,
    encerramento_tipo: "manual_completar"
  });

  assert.equal(result.success, true);
});

test("exige selecionar turma ou estudantes, mas não os dois", () => {
  const noTarget = createChallengeSchema.safeParse({
    quiz_id: quizId,
    encerramento_tipo: "manual_completar"
  });
  const duplicateTargetTypes = createChallengeSchema.safeParse({
    quiz_id: quizId,
    turma_id: classId,
    estudante_ids: [studentId],
    encerramento_tipo: "manual_completar"
  });

  assert.equal(noTarget.success, false);
  assert.equal(duplicateTargetTypes.success, false);
});

test("aceita os três modos de encerramento", () => {
  const manualGrace = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "manual_completar"
  });
  const manualBlock = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "manual_bloquear"
  });
  const deadline = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "prazo",
    data_limite: "2030-12-10T12:00:00Z"
  });

  assert.equal(manualGrace.success, true);
  assert.equal(manualBlock.success, true);
  assert.equal(deadline.success, true);
});

test("exige prazo apenas no modo com data limite", () => {
  const noDeadline = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "prazo"
  });
  const unexpectedDeadline = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId],
    encerramento_tipo: "manual_bloquear",
    data_limite: "2026-12-10T12:00:00Z"
  });

  assert.equal(noDeadline.success, false);
  assert.equal(unexpectedDeadline.success, false);
});

test("rejeita participantes duplicados", () => {
  const result = createChallengeSchema.safeParse({
    quiz_id: quizId,
    estudante_ids: [studentId, studentId],
    encerramento_tipo: "manual_bloquear"
  });

  assert.equal(result.success, false);
});

test("calcula média de progresso incluindo participantes sem início", () => {
  assert.equal(calculateProgress([
    { progresso: 50 },
    { progresso: 100 },
    { progresso: 0 }
  ]), 50);
  assert.equal(calculateProgress([]), 0);
});
