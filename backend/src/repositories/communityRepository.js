const database = require("../config/database");

async function getOwnedQuiz(quizId, userId) {
  const result = await database.query(
    `SELECT id, usuario_criador_id, titulo, descricao, categoria, nivel,
            quantidade_questoes, publico, publicado_em, status
     FROM quizzes
     WHERE id = $1 AND usuario_criador_id = $2`,
    [quizId, userId]
  );
  return result.rows[0] || null;
}

async function publishQuiz(quizId, data) {
  const result = await database.query(
    `UPDATE quizzes
     SET publico = TRUE,
         publicado_em = NOW(),
         descricao = COALESCE($2, descricao),
         categoria = COALESCE($3, categoria),
         nivel = COALESCE($4, nivel),
         atualizado_em = NOW()
     WHERE id = $1
     RETURNING id, titulo, descricao, categoria, nivel, quantidade_questoes,
               publico, publicado_em`,
    [quizId, data.descricao || null, data.categoria || null, data.nivel || null]
  );
  return result.rows[0] || null;
}

async function unpublishQuiz(quizId, userId) {
  await database.query(
    `UPDATE quizzes
     SET publico = FALSE, publicado_em = NULL, atualizado_em = NOW()
     WHERE id = $1 AND usuario_criador_id = $2`,
    [quizId, userId]
  );
}

async function searchCommunity(filters) {
  const conditions = ["q.publico = TRUE", "q.status = 'pronto'"];
  const params = [];

  if (filters.busca) {
    params.push(`%${filters.busca}%`);
    conditions.push(`(q.titulo ILIKE $${params.length} OR q.descricao ILIKE $${params.length})`);
  }
  if (filters.categoria) {
    params.push(filters.categoria);
    conditions.push(`q.categoria = $${params.length}`);
  }
  if (filters.nivel) {
    params.push(filters.nivel);
    conditions.push(`q.nivel = $${params.length}`);
  }

  params.push(50);
  const result = await database.query(
    `SELECT q.id, q.titulo, q.descricao, q.categoria, q.nivel,
            q.quantidade_questoes, q.publicado_em, u.nome AS autor
     FROM quizzes q
     JOIN usuarios u ON u.id = q.usuario_criador_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY q.publicado_em DESC
     LIMIT $${params.length}`,
    params
  );
  return result.rows;
}

async function saveQuiz(userId, quizId) {
  const result = await database.query(
    `INSERT INTO quizzes_salvos (usuario_id, quiz_id)
     VALUES ($1, $2)
     ON CONFLICT (usuario_id, quiz_id) DO UPDATE SET salvo_em = NOW()
     RETURNING id, usuario_id, quiz_id, salvo_em`,
    [userId, quizId]
  );
  return result.rows[0];
}

async function removeSavedQuiz(userId, quizId) {
  await database.query(
    "DELETE FROM quizzes_salvos WHERE usuario_id = $1 AND quiz_id = $2",
    [userId, quizId]
  );
}

async function listLibrary(userId) {
  const result = await database.query(
    `SELECT q.id, q.titulo, q.descricao, q.categoria, q.nivel,
            q.quantidade_questoes, q.publico, q.usuario_criador_id = $1 AS proprio,
            q.criado_em
     FROM quizzes q
     WHERE q.usuario_criador_id = $1
        OR EXISTS (
          SELECT 1 FROM quizzes_salvos qs
          WHERE qs.usuario_id = $1 AND qs.quiz_id = q.id
        )
     ORDER BY q.criado_em DESC
     LIMIT 100`,
    [userId]
  );
  return result.rows;
}

async function reportQuiz(userId, quizId, motivo) {
  const result = await database.query(
    `INSERT INTO denuncias (usuario_id, quiz_id, motivo)
     VALUES ($1, $2, $3)
     ON CONFLICT (usuario_id, quiz_id)
     DO UPDATE SET motivo = EXCLUDED.motivo, status = 'pendente',
                   criada_em = NOW()
     RETURNING id, usuario_id, quiz_id, motivo, status, criada_em`,
    [userId, quizId, motivo]
  );
  return result.rows[0];
}

module.exports = {
  getOwnedQuiz,
  publishQuiz,
  unpublishQuiz,
  searchCommunity,
  saveQuiz,
  removeSavedQuiz,
  listLibrary,
  reportQuiz
};
