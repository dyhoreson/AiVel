const database = require("../config/database");
const userRepository = require("../repositories/userRepository");
const { AppError } = require("../middlewares/errorHandler");

async function requireRole(userId, role) {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }
  if (user.tipo_usuario !== role) {
    throw new AppError(403, "FORBIDDEN", "Ação não permitida para este perfil");
  }
  return user;
}

async function joinTeacher(studentId, invitationCode) {
  await requireRole(studentId, "estudante");
  const teacherResult = await database.query(
    `SELECT id, nome, email
     FROM usuarios
     WHERE codigo_convite = $1 AND tipo_usuario = 'professor'`,
    [invitationCode]
  );
  const teacher = teacherResult.rows[0];
  if (!teacher) {
    throw new AppError(404, "INVITE_CODE_NOT_FOUND", "Código de professor não encontrado");
  }

  await database.query(
    `INSERT INTO professores_estudantes (professor_id, estudante_id)
     VALUES ($1, $2)
     ON CONFLICT (professor_id, estudante_id) DO NOTHING`,
    [teacher.id, studentId]
  );

  return {
    id: teacher.id,
    nome: teacher.nome,
    email: teacher.email
  };
}

async function getTeachers(studentId) {
  await requireRole(studentId, "estudante");
  const result = await database.query(
    `SELECT u.id, u.nome, u.email, pe.vinculado_em
     FROM professores_estudantes pe
     JOIN usuarios u ON u.id = pe.professor_id
     WHERE pe.estudante_id = $1
     ORDER BY pe.vinculado_em DESC`,
    [studentId]
  );
  return result.rows;
}

async function getStudents(teacherId) {
  await requireRole(teacherId, "professor");
  const result = await database.query(
    `SELECT u.id, u.nome, u.email, pe.vinculado_em
     FROM professores_estudantes pe
     JOIN usuarios u ON u.id = pe.estudante_id
     WHERE pe.professor_id = $1
     ORDER BY u.nome`,
    [teacherId]
  );
  return result.rows;
}

module.exports = { joinTeacher, getTeachers, getStudents };
