const crypto = require("crypto");

const database = require("../config/database");
const userRepository = require("../repositories/userRepository");
const classRepository = require("../repositories/classRepository");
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

async function listClasses(userId) {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }
  const classes = user.tipo_usuario === "professor"
    ? await classRepository.listTeacherClasses(userId)
    : await classRepository.listStudentClasses(userId);
  return { tipoUsuario: user.tipo_usuario, turmas: classes };
}

async function createClass(teacherId, data) {
  await requireRole(teacherId, "professor");
  return classRepository.createClass(teacherId, {
    ...data,
    tokenConvite: crypto.randomBytes(24).toString("hex"),
    codigoConvite: crypto.randomBytes(6).toString("hex").toUpperCase()
  });
}

async function getClass(userId, classId) {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }

  if (user.tipo_usuario === "professor") {
    const classroom = await classRepository.getTeacherClass(userId, classId);
    if (!classroom) {
      throw new AppError(404, "CLASS_NOT_FOUND", "Turma não encontrada");
    }
    const participants = await classRepository.getClassParticipants(classId);
    return { turma: classroom, participantes: participants };
  }

  const classroom = await classRepository.getStudentClass(userId, classId);
  if (!classroom) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Turma não encontrada");
  }
  return { turma: classroom };
}

async function addStudentByCode(teacherId, classId, code) {
  await requireRole(teacherId, "professor");
  const client = await database.pool.connect();
  try {
    await client.query("BEGIN");
    const classroom = await classRepository.getTeacherClass(
      teacherId,
      classId,
      client,
      true
    );
    if (!classroom) {
      throw new AppError(404, "CLASS_NOT_FOUND", "Turma não encontrada");
    }
    const student = await classRepository.getStudentByCode(client, code);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "ID de estudante não encontrado");
    }
    await classRepository.linkStudentToTeacher(client, teacherId, student.id);
    const added = await classRepository.addParticipant(client, classId, student.id);
    await client.query("COMMIT");
    return { student, added };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function joinByInvite(studentId, token) {
  await requireRole(studentId, "estudante");
  const client = await database.pool.connect();
  try {
    await client.query("BEGIN");
    const classroom = await classRepository.getClassByInviteToken(client, token);
    if (!classroom) {
      throw new AppError(404, "CLASS_INVITE_NOT_FOUND", "Convite de turma inválido");
    }
    await classRepository.linkStudentToTeacher(client, classroom.professor_id, studentId);
    const added = await classRepository.addParticipant(client, classroom.id, studentId);
    await client.query("COMMIT");
    return { turma: classroom, added };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function removeStudent(teacherId, classId, studentId) {
  await requireRole(teacherId, "professor");
  const removed = await classRepository.removeParticipant(teacherId, classId, studentId);
  if (!removed) {
    throw new AppError(404, "CLASS_MEMBER_NOT_FOUND", "Estudante não encontrado nesta turma");
  }
}

async function deleteClass(teacherId, classId) {
  await requireRole(teacherId, "professor");
  const deleted = await classRepository.deleteClass(teacherId, classId);
  if (!deleted) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Turma não encontrada");
  }
}

module.exports = {
  listClasses,
  createClass,
  getClass,
  addStudentByCode,
  joinByInvite,
  removeStudent,
  deleteClass
};
