const test = require("node:test");
const assert = require("node:assert/strict");

const { publishSchema } = require("../src/validators/communityValidator");
const { shuffleQuestionIds } = require("../src/services/communityService");

test("publicação exige confirmação de direitos", () => {
  const result = publishSchema.safeParse({
    confirmacao_direitos: false,
    categoria: "Exatas"
  });

  assert.equal(result.success, false);
});

test("publicação aceita confirmação explícita", () => {
  const result = publishSchema.safeParse({
    confirmacao_direitos: true,
    categoria: "Exatas",
    nivel: "intermediario"
  });

  assert.equal(result.success, true);
});

test("embaralhamento preserva todas as questões", () => {
  const original = ["q1", "q2", "q3", "q4", "q5"];
  const shuffled = shuffleQuestionIds(original);

  assert.equal(shuffled.length, original.length);
  assert.deepEqual([...shuffled].sort(), [...original].sort());
  assert.notStrictEqual(shuffled, original);
});
