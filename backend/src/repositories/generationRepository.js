const database = require("../config/database");

async function createDocument(client, data) {
  const result = await client.query(
    `INSERT INTO documentos
      (usuario_id, nome_original, tipo_mime, tamanho_bytes, caminho_arquivo, status_processamento)
     VALUES ($1, $2, $3, $4, $5, 'processando')
     RETURNING id, usuario_id, nome_original, tipo_mime, tamanho_bytes, status_processamento, criado_em`,
    [data.userId, data.originalName, data.mimeType, data.size, data.internalPath]
  );

  return result.rows[0];
}

async function updateDocumentStatus(client, documentId, status) {
  await client.query(
    "UPDATE documentos SET status_processamento = $2 WHERE id = $1",
    [documentId, status]
  );
}

async function createGeneratedQuiz(client, data) {
  const quizResult = await client.query(
    `INSERT INTO quizzes
      (usuario_criador_id, documento_id, titulo, descricao, categoria,
       nivel, quantidade_questoes, publico, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, 'pronto')
     RETURNING id, usuario_criador_id, documento_id, titulo, descricao,
       categoria, nivel, quantidade_questoes, publico, status, criado_em, atualizado_em`,
    [
      data.userId,
      data.documentId,
      data.result.titulo_sugerido,
      data.result.assunto_principal,
      null,
      null,
      data.quantity
    ]
  );

  const quiz = quizResult.rows[0];

  for (let index = 0; index < data.result.questoes.length; index += 1) {
    const sourceQuestion = data.result.questoes[index];
    const questionResult = await client.query(
      `INSERT INTO questoes
        (quiz_id, enunciado, explicacao, referencia_conteudo, dificuldade, ordem_original)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        quiz.id,
        sourceQuestion.enunciado,
        sourceQuestion.explicacao,
        sourceQuestion.referencia_conteudo || null,
        sourceQuestion.dificuldade,
        index + 1
      ]
    );

    const questionId = questionResult.rows[0].id;

    for (const alternative of sourceQuestion.alternativas) {
      await client.query(
        `INSERT INTO alternativas
          (questao_id, texto, identificador, correta)
         VALUES ($1, $2, $3, $4)`,
        [
          questionId,
          alternative.texto,
          alternative.id,
          alternative.id === sourceQuestion.resposta_correta
        ]
      );
    }
  }

  return quiz;
}

async function findDocumentById(documentId, userId) {
  const result = await database.query(
    `SELECT id, usuario_id, nome_original, tipo_mime, tamanho_bytes,
            caminho_arquivo, status_processamento, criado_em
     FROM documentos
     WHERE id = $1 AND usuario_id = $2`,
    [documentId, userId]
  );
  return result.rows[0] || null;
}

async function findQuizById(quizId, userId) {
  const quizResult = await database.query(
    `SELECT id, usuario_criador_id, documento_id, titulo, descricao,
            categoria, nivel, quantidade_questoes, publico, status, criado_em, atualizado_em
     FROM quizzes
     WHERE id = $1
       AND (
         usuario_criador_id = $2
         OR publico = TRUE
         OR EXISTS (
           SELECT 1 FROM quizzes_salvos qs
           WHERE qs.quiz_id = quizzes.id AND qs.usuario_id = $2
         )
       )`,
    [quizId, userId]
  );

  if (!quizResult.rows[0]) {
    return null;
  }

  const quiz = quizResult.rows[0];
  const questionsResult = await database.query(
    `SELECT q.id, q.enunciado, q.explicacao, q.referencia_conteudo,
            q.dificuldade, q.ordem_original,
            COALESCE(
              json_agg(json_build_object('id', a.identificador, 'texto', a.texto)
                       ORDER BY a.identificador),
              '[]'::json
            ) AS alternativas
     FROM questoes q
     LEFT JOIN alternativas a ON a.questao_id = q.id
     WHERE q.quiz_id = $1
     GROUP BY q.id
     ORDER BY q.ordem_original`,
    [quizId]
  );

  quiz.questoes = questionsResult.rows;
  return quiz;
}

module.exports = {
  createDocument,
  updateDocumentStatus,
  createGeneratedQuiz,
  findDocumentById,
  findQuizById
};
