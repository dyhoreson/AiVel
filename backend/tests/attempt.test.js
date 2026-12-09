const test = require("node:test");
const assert = require("node:assert/strict");

const {
  roundScore,
  shuffle,
  canRespondToChallenge
} = require("../src/services/attemptService");
const {
  submitAttemptSchema
} = require("../src/validators/attemptValidator");
const { saveAttemptSchema } = require("../src/validators/attemptValidator");

test("calcula nota com duas casas", () => {
  assert.equal(roundScore(2, 3), 66.67);
  assert.equal(roundScore(0, 0), 0);
});

test("embaralhamento preserva todos os IDs", () => {
  const values = ["a", "b", "c", "d"];
  const result = shuffle(values);

  assert.deepEqual([...result].sort(), [...values].sort());
  assert.notStrictEqual(result, values);
});

test("resposta exige pelo menos uma questão", () => {
  const result = submitAttemptSchema.safeParse({ respostas: [] });
  assert.equal(result.success, false);
});

test("resposta aceita UUIDs válidos", () => {
  const result = submitAttemptSchema.safeParse({
    respostas: [{
      questao_id: "58f138cf-1f4c-4e1c-ae9d-c66f0d5d3bb2",
      alternativa_id: "f020a47e-b6f1-4f40-bf9a-e3f31a07d2cb"
    }]
  });
  assert.equal(result.success, true);
});

test("resposta parcial aceita uma alternativa selecionada", () => {
  const result = saveAttemptSchema.safeParse({
    respostas: [{
      questao_id: "58f138cf-1f4c-4e1c-ae9d-c66f0d5d3bb2",
      alternativa_id: "f020a47e-b6f1-4f40-bf9a-e3f31a07d2cb"
    }]
  });

  assert.equal(result.success, true);
});

test("aplica as três regras de encerramento aos desafios", () => {
  const attempt = { iniciada_em: "2026-12-01T10:00:00Z" };
  const closedAt = "2026-12-01T11:00:00Z";
  const now = new Date("2026-12-01T12:00:00Z").getTime();

  assert.equal(canRespondToChallenge(attempt, {
    status: "encerrado",
    encerramento_tipo: "manual_completar",
    encerrado_em: closedAt
  }, now), true);
  assert.equal(canRespondToChallenge(attempt, {
    status: "encerrado",
    encerramento_tipo: "manual_bloquear",
    encerrado_em: closedAt
  }, now), false);
  assert.equal(canRespondToChallenge(attempt, {
    status: "aberto",
    encerramento_tipo: "prazo",
    data_limite: "2026-12-01T13:00:00Z"
  }, now), true);
  assert.equal(canRespondToChallenge(attempt, {
    status: "aberto",
    encerramento_tipo: "prazo",
    data_limite: "2026-12-01T11:00:00Z"
  }, now), false);
});
