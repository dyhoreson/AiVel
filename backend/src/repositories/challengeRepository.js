const database = require("../config/database");

const challengeSummarySelect = `
  SELECT d.id, d.quiz_id, d.turma_id, turma.nome AS turma_nome,
         q.titulo, q.quantidade_questoes,
         CASE
           WHEN d.status = 'encerrado'
             OR (d.encerramento_tipo = 'prazo' AND d.data_limite <= NOW())
           THEN 'encerrado'
           ELSE 'aberto'
         END AS status,
         d.encerramento_tipo, d.data_limite, d.criado_em, d.encerrado_em,
         COUNT(DISTINCT dp.estudante_id)::int AS total_participantes,
         COALESCE(
           AVG(COALESCE(
             100.0 * COALESCE(respondidas.total, 0) / NULLIF(questoes.total, 0),
             0
           )),
           0
         )::float AS progresso_total
  FROM desafios d
  JOIN quizzes q ON q.id = d.quiz_id
  LEFT JOIN turmas turma ON turma.id = d.turma_id
  LEFT JOIN desafio_participantes dp ON dp.desafio_id = d.id
  LEFT JOIN tentativas t
    ON t.desafio_id = d.id AND t.usuario_id = dp.estudante_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT ru.questao_id)::int AS total
    FROM respostas_usuario ru
    WHERE ru.tentativa_id = t.id
  ) respondidas ON TRUE
  CROSS JOIN LATERAL (
    SELECT COUNT(*)::int AS total
    FROM questoes que
    WHERE que.quiz_id = q.id
  ) questoes
`;

const participantProgressSelect = `
  SELECT u.id, u.nome, u.email, t.id AS tentativa_id,
         CASE
           WHEN t.finalizada_em IS NOT NULL THEN 'finalizado'
           WHEN t.id IS NOT NULL THEN 'em_andamento'
           ELSE 'nao_iniciado'
         END AS status,
         COALESCE(respondidas.total, 0)::int AS questoes_respondidas,
         questoes.total AS total_questoes,
         ROUND(
           COALESCE(
             100.0 * COALESCE(respondidas.total, 0) / NULLIF(questoes.total, 0),
             0
           ),
           2
         )::float AS progresso,
         CASE WHEN t.finalizada_em IS NOT NULL THEN t.nota ELSE NULL END::float AS nota,
         t.iniciada_em, t.finalizada_em
  FROM desafio_participantes dp
  JOIN usuarios u ON u.id = dp.estudante_id
  JOIN desafios d ON d.id = dp.desafio_id
  JOIN quizzes q ON q.id = d.quiz_id
  CROSS JOIN LATERAL (
    SELECT COUNT(*)::int AS total
    FROM questoes que
    WHERE que.quiz_id = q.id
  ) questoes
  LEFT JOIN tentativas t
    ON t.desafio_id = dp.desafio_id AND t.usuario_id = dp.estudante_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT ru.questao_id)::int AS total
    FROM respostas_usuario ru
    WHERE ru.tentativa_id = t.id
  ) respondidas ON TRUE
`;

async function getOwnedQuizzes(teacherId) {
  const result = await database.query(
    `SELECT q.id, q.titulo, q.quantidade_questoes, q.criado_em,
            COUNT(que.id)::int AS total_questoes
     FROM quizzes q
     LEFT JOIN questoes que ON que.quiz_id = q.id
     WHERE q.usuario_criador_id = $1 AND q.status = 'pronto'
     GROUP BY q.id
     ORDER BY q.criado_em DESC`,
    [teacherId]
  );
  return result.rows;
}

async function getOwnedQuiz(teacherId, quizId) {
  const result = await database.query(
    `SELECT id, titulo, quantidade_questoes, status
     FROM quizzes
     WHERE id = $1 AND usuario_criador_id = $2`,
    [quizId, teacherId]
  );
  return result.rows[0] || null;
}

async function getLinkedStudentIds(teacherId, studentIds) {
  const result = await database.query(
    `SELECT estudante_id
     FROM professores_estudantes
     WHERE professor_id = $1 AND estudante_id = ANY($2::uuid[])`,
    [teacherId, studentIds]
  );
  return result.rows.map((row) => row.estudante_id);
}

async function createChallenge(client, data) {
  const challengeResult = await client.query(
    `INSERT INTO desafios
       (professor_id, quiz_id, turma_id, encerramento_tipo, data_limite)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, professor_id, quiz_id, turma_id, status, encerramento_tipo,
               data_limite, criado_em`,
    [data.teacherId, data.quizId, data.classId, data.closingType, data.deadline]
  );
  const challenge = challengeResult.rows[0];

  await client.query(
    `INSERT INTO desafio_participantes (desafio_id, estudante_id)
     SELECT $1, ids.estudante_id
     FROM UNNEST($2::uuid[]) AS ids(estudante_id)`,
    [challenge.id, data.studentIds]
  );

  return challenge;
}

async function listTeacherChallenges(teacherId) {
  const result = await database.query(
    `${challengeSummarySelect}
     WHERE d.professor_id = $1
     GROUP BY d.id, q.id, questoes.total, turma.nome
     ORDER BY d.criado_em DESC`,
    [teacherId]
  );
  return result.rows;
}

async function listStudentChallenges(studentId) {
  const result = await database.query(
    `SELECT d.id, d.quiz_id, d.turma_id, turma.nome AS turma_nome,
            q.titulo, q.quantidade_questoes,
            CASE
              WHEN d.status = 'encerrado'
                OR (d.encerramento_tipo = 'prazo' AND d.data_limite <= NOW())
              THEN 'encerrado'
              ELSE 'aberto'
            END AS status,
            d.encerramento_tipo, d.data_limite, d.criado_em,
            t.id AS tentativa_id, t.finalizada_em,
            COALESCE(respondidas.total, 0)::int AS questoes_respondidas,
            questoes.total AS total_questoes,
            ROUND(
              COALESCE(
                100.0 * COALESCE(respondidas.total, 0) / NULLIF(questoes.total, 0),
                0
              ),
              2
            )::float AS progresso,
            CASE WHEN t.finalizada_em IS NOT NULL THEN t.nota ELSE NULL END::float AS nota
     FROM desafio_participantes dp
     JOIN desafios d ON d.id = dp.desafio_id
     JOIN quizzes q ON q.id = d.quiz_id
     LEFT JOIN turmas turma ON turma.id = d.turma_id
     CROSS JOIN LATERAL (
       SELECT COUNT(*)::int AS total
       FROM questoes que
       WHERE que.quiz_id = q.id
     ) questoes
     LEFT JOIN tentativas t
       ON t.desafio_id = d.id AND t.usuario_id = dp.estudante_id
     LEFT JOIN LATERAL (
       SELECT COUNT(DISTINCT ru.questao_id)::int AS total
       FROM respostas_usuario ru
       WHERE ru.tentativa_id = t.id
     ) respondidas ON TRUE
     WHERE dp.estudante_id = $1
     ORDER BY d.criado_em DESC`,
    [studentId]
  );
  return result.rows;
}

async function getTeacherChallenge(teacherId, challengeId) {
  const result = await database.query(
    `${challengeSummarySelect}
     WHERE d.professor_id = $1 AND d.id = $2
     GROUP BY d.id, q.id, questoes.total, turma.nome`,
    [teacherId, challengeId]
  );
  return result.rows[0] || null;
}

async function getStudentChallenge(studentId, challengeId) {
  const result = await database.query(
    `SELECT d.id, d.quiz_id, d.turma_id, turma.nome AS turma_nome,
            q.titulo, q.quantidade_questoes,
            CASE
              WHEN d.status = 'encerrado'
                OR (d.encerramento_tipo = 'prazo' AND d.data_limite <= NOW())
              THEN 'encerrado'
              ELSE 'aberto'
            END AS status,
            d.encerramento_tipo, d.data_limite, d.criado_em,
            t.id AS tentativa_id, t.finalizada_em,
            COALESCE(respondidas.total, 0)::int AS questoes_respondidas,
            questoes.total AS total_questoes,
            ROUND(
              COALESCE(
                100.0 * COALESCE(respondidas.total, 0) / NULLIF(questoes.total, 0),
                0
              ),
              2
            )::float AS progresso,
            CASE WHEN t.finalizada_em IS NOT NULL THEN t.nota ELSE NULL END::float AS nota
     FROM desafio_participantes dp
     JOIN desafios d ON d.id = dp.desafio_id
     JOIN quizzes q ON q.id = d.quiz_id
     LEFT JOIN turmas turma ON turma.id = d.turma_id
     CROSS JOIN LATERAL (
       SELECT COUNT(*)::int AS total
       FROM questoes que
       WHERE que.quiz_id = q.id
     ) questoes
     LEFT JOIN tentativas t
       ON t.desafio_id = d.id AND t.usuario_id = dp.estudante_id
     LEFT JOIN LATERAL (
       SELECT COUNT(DISTINCT ru.questao_id)::int AS total
       FROM respostas_usuario ru
       WHERE ru.tentativa_id = t.id
     ) respondidas ON TRUE
     WHERE dp.estudante_id = $1 AND d.id = $2`,
    [studentId, challengeId]
  );
  return result.rows[0] || null;
}

async function getChallengeParticipants(challengeId) {
  const result = await database.query(
    `${participantProgressSelect}
     WHERE dp.desafio_id = $1
     ORDER BY u.nome`,
    [challengeId]
  );
  return result.rows;
}

async function getStudentChallengeParticipants(challengeId, studentId) {
  const result = await database.query(
    `${participantProgressSelect}
     WHERE dp.desafio_id = $1 AND dp.estudante_id = $2`,
    [challengeId, studentId]
  );
  return result.rows[0] || null;
}

async function getChallengeReportData(teacherId, challengeId) {
  const challengeResult = await database.query(
    `SELECT d.id, d.turma_id, turma.nome AS turma_nome,
            d.status AS persisted_status, d.encerramento_tipo,
            d.data_limite, d.criado_em, d.encerrado_em,
            q.titulo AS titulo_quiz, q.quantidade_questoes,
            professor.nome AS nome_professor,
            CASE
              WHEN d.status = 'encerrado'
                OR (d.encerramento_tipo = 'prazo' AND d.data_limite <= NOW())
              THEN 'encerrado'
              ELSE 'aberto'
            END AS status,
            (SELECT COUNT(*)::int FROM questoes que WHERE que.quiz_id = q.id)
              AS total_questoes
     FROM desafios d
     JOIN quizzes q ON q.id = d.quiz_id
     LEFT JOIN turmas turma ON turma.id = d.turma_id
     JOIN usuarios professor ON professor.id = d.professor_id
     WHERE d.id = $1 AND d.professor_id = $2`,
    [challengeId, teacherId]
  );
  const challenge = challengeResult.rows[0] || null;
  if (!challenge) return null;

  const participantsResult = await database.query(
    `SELECT u.id, u.nome, u.email, t.id AS tentativa_id,
            CASE
              WHEN t.finalizada_em IS NOT NULL THEN 'finalizado'
              WHEN t.id IS NOT NULL THEN 'em_andamento'
              ELSE 'nao_iniciado'
            END AS status,
            t.nota, t.finalizada_em,
            COALESCE(respondidas.total, 0)::int AS questoes_respondidas,
            ROUND(
              COALESCE(
                100.0 * COALESCE(respondidas.total, 0) / NULLIF($2::int, 0),
                0
              ),
              2
            )::float AS progresso,
            COALESCE(respostas.detalhes, '[]'::json) AS respostas
     FROM desafio_participantes dp
     JOIN usuarios u ON u.id = dp.estudante_id
     LEFT JOIN tentativas t
       ON t.desafio_id = dp.desafio_id AND t.usuario_id = dp.estudante_id
     LEFT JOIN LATERAL (
       SELECT COUNT(DISTINCT ru.questao_id)::int AS total
       FROM respostas_usuario ru
       WHERE ru.tentativa_id = t.id
     ) respondidas ON TRUE
     LEFT JOIN LATERAL (
       SELECT json_agg(
         json_build_object(
           'ordem', que.ordem_original,
           'enunciado', que.enunciado,
           'alternativa_selecionada', json_build_object(
             'id', selecionada.identificador,
             'texto', selecionada.texto
           ),
           'alternativa_correta', json_build_object(
             'id', correta.identificador,
             'texto', correta.texto
           ),
           'acertou', ru.correta,
           'explicacao', que.explicacao
         )
         ORDER BY que.ordem_original
       ) AS detalhes
       FROM respostas_usuario ru
       JOIN questoes que ON que.id = ru.questao_id
       JOIN alternativas selecionada ON selecionada.id = ru.alternativa_id
       JOIN alternativas correta
         ON correta.questao_id = que.id AND correta.correta = TRUE
       WHERE ru.tentativa_id = t.id
     ) respostas ON TRUE
     WHERE dp.desafio_id = $1
     ORDER BY u.nome`,
    [challengeId, challenge.total_questoes]
  );

  return { challenge, participants: participantsResult.rows };
}

async function closeChallenge(teacherId, challengeId) {
  const result = await database.query(
    `UPDATE desafios
     SET status = 'encerrado', encerrado_em = COALESCE(encerrado_em, NOW())
     WHERE id = $1 AND professor_id = $2 AND status = 'aberto'
     RETURNING id, status, encerrado_em`,
    [challengeId, teacherId]
  );
  return result.rows[0] || null;
}

module.exports = {
  getOwnedQuizzes,
  getOwnedQuiz,
  getLinkedStudentIds,
  createChallenge,
  listTeacherChallenges,
  listStudentChallenges,
  getTeacherChallenge,
  getStudentChallenge,
  getChallengeParticipants,
  getStudentChallengeParticipants,
  getChallengeReportData,
  closeChallenge
};
