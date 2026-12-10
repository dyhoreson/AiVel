const database = require("../config/database");

async function createClass(teacherId, data) {
  const result = await database.query(
    `INSERT INTO turmas (professor_id, nome, descricao, token_convite, codigo_convite)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, professor_id, nome, descricao, token_convite, codigo_convite, criado_em`,
    [teacherId, data.nome, data.descricao, data.tokenConvite, data.codigoConvite]
  );
  return result.rows[0];
}

async function listTeacherClasses(teacherId) {
  const result = await database.query(
    `SELECT t.id, t.nome, t.descricao, t.criado_em,
            COUNT(tp.estudante_id)::int AS total_estudantes
     FROM turmas t
     LEFT JOIN turma_participantes tp ON tp.turma_id = t.id
     WHERE t.professor_id = $1
     GROUP BY t.id
     ORDER BY t.criado_em DESC`,
    [teacherId]
  );
  return result.rows;
}

async function listStudentClasses(studentId) {
  const result = await database.query(
    `SELECT t.id, t.nome, t.descricao, t.criado_em,
            professor.id AS professor_id, professor.nome AS professor_nome
     FROM turma_participantes tp
     JOIN turmas t ON t.id = tp.turma_id
     JOIN usuarios professor ON professor.id = t.professor_id
     WHERE tp.estudante_id = $1
     ORDER BY t.criado_em DESC`,
    [studentId]
  );
  return result.rows;
}

async function getTeacherClass(teacherId, classId, executor = database, forUpdate = false) {
  const result = await executor.query(
    `SELECT id, professor_id, nome, descricao, token_convite, criado_em
     FROM turmas
     WHERE professor_id = $1 AND id = $2
     ${forUpdate ? "FOR UPDATE" : ""}`,
    [teacherId, classId]
  );
  return result.rows[0] || null;
}

async function getStudentClass(studentId, classId) {
  const result = await database.query(
    `SELECT t.id, t.nome, t.descricao, t.criado_em,
            professor.id AS professor_id, professor.nome AS professor_nome
     FROM turma_participantes tp
     JOIN turmas t ON t.id = tp.turma_id
     JOIN usuarios professor ON professor.id = t.professor_id
     WHERE tp.estudante_id = $1 AND t.id = $2`,
    [studentId, classId]
  );
  return result.rows[0] || null;
}

async function getClassParticipants(classId) {
  const result = await database.query(
    `SELECT u.id, u.nome, u.email, tp.adicionado_em
     FROM turma_participantes tp
     JOIN usuarios u ON u.id = tp.estudante_id
     WHERE tp.turma_id = $1
     ORDER BY u.nome`,
    [classId]
  );
  return result.rows;
}

async function getStudentByCode(executor, code) {
  const result = await executor.query(
    `SELECT id, nome, email, codigo_aluno
     FROM usuarios
     WHERE codigo_aluno = $1 AND tipo_usuario = 'estudante'`,
    [code]
  );
  return result.rows[0] || null;
}

async function getClassByInviteToken(executor, token) {
  const result = await executor.query(
    `SELECT id, professor_id, nome, descricao
     FROM turmas
     WHERE token_convite = $1
     FOR UPDATE`,
    [token]
  );
  return result.rows[0] || null;
}

async function linkStudentToTeacher(executor, teacherId, studentId) {
  await executor.query(
    `INSERT INTO professores_estudantes (professor_id, estudante_id)
     VALUES ($1, $2)
     ON CONFLICT (professor_id, estudante_id) DO NOTHING`,
    [teacherId, studentId]
  );
}

async function addParticipant(executor, classId, studentId) {
  const result = await executor.query(
    `INSERT INTO turma_participantes (turma_id, estudante_id)
     VALUES ($1, $2)
     ON CONFLICT (turma_id, estudante_id) DO NOTHING
     RETURNING estudante_id`,
    [classId, studentId]
  );
  return result.rowCount > 0;
}

async function removeParticipant(teacherId, classId, studentId) {
  const result = await database.query(
    `DELETE FROM turma_participantes tp
     USING turmas t
     WHERE tp.turma_id = t.id
       AND t.professor_id = $1 AND tp.turma_id = $2 AND tp.estudante_id = $3
     RETURNING tp.estudante_id`,
    [teacherId, classId, studentId]
  );
  return result.rowCount > 0;
}

async function deleteClass(teacherId, classId) {
  const result = await database.query(
    `DELETE FROM turmas
     WHERE professor_id = $1 AND id = $2
     RETURNING id`,
    [teacherId, classId]
  );
  return result.rowCount > 0;
}

module.exports = {
  createClass,
  listTeacherClasses,
  listStudentClasses,
  getTeacherClass,
  getStudentClass,
  getClassParticipants,
  getStudentByCode,
  getClassByInviteToken,
  linkStudentToTeacher,
  addParticipant,
  removeParticipant,
  deleteClass
};
