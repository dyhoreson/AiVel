const database = require("../config/database");

async function getAccessibleQuiz(quizId, userId) {
  const result = await database.query(
    `SELECT id, usuario_criador_id, titulo, quantidade_questoes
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
  return result.rows[0] || null;
}

async function getQuizQuestions(quizId, executor = database) {
  const result = await executor.query(
    `SELECT q.id AS questao_id, q.enunciado, q.explicacao,
            q.referencia_conteudo, q.ordem_original,
            a.id AS alternativa_id, a.identificador, a.texto, a.correta
     FROM questoes q
     LEFT JOIN alternativas a ON a.questao_id = q.id
     WHERE q.quiz_id = $1
     ORDER BY q.ordem_original, a.identificador`,
    [quizId]
  );
  return result.rows;
}

async function createAttempt(client, data) {
  const result = await client.query(
    `INSERT INTO tentativas
      (usuario_id, quiz_id, desafio_id, nota, total_questoes, total_acertos, total_erros,
       ordem_questoes, ordem_alternativas, iniciada_em, finalizada_em, duracao_segundos)
     VALUES ($1, $2, $3, 0, $4, 0, $4, $5, $6, NOW(), NULL, 0)
     RETURNING id, usuario_id, quiz_id, desafio_id, ordem_questoes, ordem_alternativas,
               iniciada_em`,
    [
      data.userId,
      data.quizId,
      data.challengeId || null,
      data.totalQuestions,
      JSON.stringify(data.questionOrder),
      JSON.stringify(data.alternativeOrder)
    ]
  );
  return result.rows[0];
}

async function getAttempt(attemptId, userId, executor = database, forUpdate = false) {
  const result = await executor.query(
    `SELECT id, usuario_id, quiz_id, desafio_id, nota, total_questoes, total_acertos,
            total_erros, ordem_questoes, ordem_alternativas, iniciada_em,
            finalizada_em, duracao_segundos
     FROM tentativas
     WHERE id = $1 AND usuario_id = $2
     ${forUpdate ? "FOR UPDATE" : ""}`,
    [attemptId, userId]
  );
  return result.rows[0] || null;
}

async function getChallengeForStudent(challengeId, studentId, executor = database, forUpdate = false) {
  const result = await executor.query(
    `SELECT d.id, d.quiz_id, d.status, d.encerramento_tipo,
            d.data_limite, d.encerrado_em, q.titulo
     FROM desafios d
     JOIN desafio_participantes dp ON dp.desafio_id = d.id
     JOIN usuarios u ON u.id = dp.estudante_id AND u.tipo_usuario = 'estudante'
     JOIN quizzes q ON q.id = d.quiz_id
     WHERE d.id = $1 AND dp.estudante_id = $2
     ${forUpdate ? "FOR UPDATE OF d" : ""}`,
    [challengeId, studentId]
  );
  return result.rows[0] || null;
}

async function getChallengeAttempt(client, challengeId, studentId) {
  const result = await client.query(
    `SELECT id, usuario_id, quiz_id, desafio_id, nota, total_questoes,
            total_acertos, total_erros, ordem_questoes, ordem_alternativas,
            iniciada_em, finalizada_em, duracao_segundos
     FROM tentativas
     WHERE desafio_id = $1 AND usuario_id = $2
     FOR UPDATE`,
    [challengeId, studentId]
  );
  return result.rows[0] || null;
}

async function getAttemptResponses(attemptId, executor = database) {
  const result = await executor.query(
    `SELECT questao_id, alternativa_id
     FROM respostas_usuario
     WHERE tentativa_id = $1`,
    [attemptId]
  );
  return result.rows;
}

async function getChallengeState(challengeId, executor = database, forUpdate = false) {
  const result = await executor.query(
    `SELECT status, encerramento_tipo, data_limite, encerrado_em
     FROM desafios
     WHERE id = $1
     ${forUpdate ? "FOR UPDATE" : ""}`,
    [challengeId]
  );
  return result.rows[0] || null;
}

async function saveResponses(client, attemptId, responses) {
  for (const response of responses) {
    await client.query(
      `INSERT INTO respostas_usuario
        (tentativa_id, questao_id, alternativa_id, correta)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (tentativa_id, questao_id)
       DO UPDATE SET alternativa_id = EXCLUDED.alternativa_id,
                     correta = EXCLUDED.correta,
                     respondida_em = NOW()`,
      [attemptId, response.questaoId, response.alternativeId, response.correct]
    );
  }
}

async function countAttemptResponses(attemptId, executor = database) {
  const result = await executor.query(
    `SELECT COUNT(DISTINCT questao_id)::int AS total
     FROM respostas_usuario
     WHERE tentativa_id = $1`,
    [attemptId]
  );
  return result.rows[0].total;
}

async function getAttemptForCorrection(attemptId, userId) {
  const attempt = await getAttempt(attemptId, userId);
  if (!attempt) return null;

  const quizResult = await database.query(
    `SELECT q.id, q.titulo FROM quizzes q
     WHERE q.id = $1`,
    [attempt.quiz_id]
  );

  const responsesResult = await database.query(
    `SELECT ru.questao_id, ru.alternativa_id, ru.correta,
            que.enunciado, que.explicacao,
            selected.identificador AS alternativa_selecionada,
            selected.texto AS texto_selecionado,
            correct.identificador AS alternativa_correta,
            correct.texto AS texto_correto
     FROM respostas_usuario ru
     JOIN questoes que ON que.id = ru.questao_id
     JOIN alternativas selected ON selected.id = ru.alternativa_id
     JOIN alternativas correct ON correct.questao_id = ru.questao_id
       AND correct.correta = TRUE
     WHERE ru.tentativa_id = $1
     ORDER BY que.ordem_original`,
    [attemptId]
  );

  return {
    attempt,
    quiz: quizResult.rows[0] || null,
    responses: responsesResult.rows
  };
}

async function finalizeAttempt(client, data) {
  const result = await client.query(
    `UPDATE tentativas
     SET nota = $2, total_acertos = $3, total_erros = $4,
         finalizada_em = NOW(),
         duracao_segundos = GREATEST(0, $5)
     WHERE id = $1 AND finalizada_em IS NULL
     RETURNING id`,
    [
      data.attemptId,
      data.note,
      data.correct,
      data.incorrect,
      data.durationSeconds
    ]
  );

  if (!result.rows[0]) return false;
  await saveResponses(
    client,
    data.attemptId,
    data.responses.map((response) => ({
      questaoId: response.questaoId,
      alternativeId: response.alternativaId,
      correct: response.correct
    }))
  );
  return true;
}

async function getStats(userId) {
  const result = await database.query(
    `SELECT COUNT(*)::int AS quizzes_respondidos,
            COALESCE(SUM(nota), 0)::float AS pontos_acumulados,
            COALESCE(AVG(nota), 0)::float AS media_geral,
            COALESCE(SUM(duracao_segundos), 0)::int AS tempo_segundos
     FROM tentativas
     WHERE usuario_id = $1 AND finalizada_em IS NOT NULL`,
    [userId]
  );
  return result.rows[0];
}

module.exports = {
  getAccessibleQuiz,
  getQuizQuestions,
  createAttempt,
  getAttempt,
  getChallengeForStudent,
  getChallengeAttempt,
  getAttemptResponses,
  getChallengeState,
  saveResponses,
  countAttemptResponses,
  getAttemptForCorrection,
  finalizeAttempt,
  getStats
};
