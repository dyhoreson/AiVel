const test = require("node:test");
const assert = require("node:assert/strict");

const {
  generationSchema,
  aiResultSchema
} = require("../src/validators/generationValidator");

test("aceita quantidade suportada", () => {
  assert.equal(generationSchema.safeParse({ quantity: "75" }).success, true);
  assert.equal(generationSchema.safeParse({ quantity: "75" }).data.quantity, 75);
});

test("rejeita quantidade fora do padrão", () => {
  assert.equal(generationSchema.safeParse({ quantity: "40" }).success, false);
});

test("valida estrutura básica da IA", () => {
  const result = aiResultSchema.safeParse({
    titulo_sugerido: "Redes",
    assunto_principal: "Fundamentos",
    questoes: [
      {
        enunciado: "O que é um roteador?",
        alternativas: [
          { id: "A", texto: "Conecta redes" },
          { id: "B", texto: "Edita imagens" },
          { id: "C", texto: "Reproduz vídeo" },
          { id: "D", texto: "Armazena energia" },
          { id: "E", texto: "Criptografa pacotes" }
        ],
        resposta_correta: "A",
        explicacao: "Encaminha pacotes entre redes.",
        dificuldade: "facil"
      }
    ]
  });

  assert.equal(result.success, true);
});

test("rejeita questão com apenas quatro alternativas", () => {
  const result = aiResultSchema.safeParse({
    titulo_sugerido: "Redes",
    assunto_principal: "Fundamentos",
    questoes: [
      {
        enunciado: "O que é um roteador?",
        alternativas: [
          { id: "A", texto: "Conecta redes" },
          { id: "B", texto: "Edita imagens" },
          { id: "C", texto: "Reproduz vídeo" },
          { id: "D", texto: "Armazena energia" }
        ],
        resposta_correta: "A",
        explicacao: "Encaminha pacotes entre redes.",
        dificuldade: "facil"
      }
    ]
  });

  assert.equal(result.success, false);
});
