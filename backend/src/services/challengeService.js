const database = require("../config/database");
const axios = require("axios");
const userRepository = require("../repositories/userRepository");
const challengeRepository = require("../repositories/challengeRepository");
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
}

function calculateProgress(participants) {
  if (!participants.length) return 0;
  return Number((
    participants.reduce((total, participant) => total + Number(participant.progresso), 0)
    / participants.length
  ).toFixed(2));
}

async function getOwnedQuizzes(teacherId) {
  await requireRole(teacherId, "professor");
  return challengeRepository.getOwnedQuizzes(teacherId);
}

async function createChallenge(teacherId, data) {
  await requireRole(teacherId, "professor");

  const quiz = await challengeRepository.getOwnedQuiz(teacherId, data.quiz_id);
  if (!quiz) {
    throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz do professor não encontrado");
  }
  if (quiz.status !== "pronto") {
    throw new AppError(409, "QUIZ_NOT_READY", "O quiz ainda não está pronto");
  }

  let studentIds = data.estudante_ids;
  if (data.turma_id) {
    const classroom = await classRepository.getTeacherClass(teacherId, data.turma_id);
    if (!classroom) {
      throw new AppError(404, "CLASS_NOT_FOUND", "Turma do professor não encontrada");
    }
    const participants = await classRepository.getClassParticipants(data.turma_id);
    studentIds = participants.map((participant) => participant.id);
    if (studentIds.length === 0) {
      throw new AppError(422, "EMPTY_CLASS", "Adicione estudantes à turma antes de criar o desafio");
    }
  }

  const linkedIds = await challengeRepository.getLinkedStudentIds(teacherId, studentIds);
  if (linkedIds.length !== studentIds.length) {
    throw new AppError(
      422,
      "STUDENT_NOT_LINKED",
      "Todos os participantes precisam estar vinculados ao professor"
    );
  }

  let deadline = null;
  if (data.encerramento_tipo === "prazo") {
    deadline = new Date(data.data_limite);
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      throw new AppError(422, "INVALID_DEADLINE", "A data limite deve estar no futuro");
    }
  }

  const client = await database.pool.connect();
  try {
    await client.query("BEGIN");
    const challenge = await challengeRepository.createChallenge(client, {
      teacherId,
      quizId: data.quiz_id,
      classId: data.turma_id || null,
      studentIds: linkedIds,
      closingType: data.encerramento_tipo,
      deadline
    });
    await client.query("COMMIT");
    return {
      ...challenge,
      titulo: quiz.titulo,
      total_participantes: linkedIds.length,
      progresso_total: 0
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function listChallenges(userId) {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }
  const challenges = user.tipo_usuario === "professor"
    ? await challengeRepository.listTeacherChallenges(userId)
    : await challengeRepository.listStudentChallenges(userId);
  return { tipoUsuario: user.tipo_usuario, desafios: challenges };
}

async function getChallenge(userId, challengeId) {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }

  if (user.tipo_usuario === "professor") {
    const challenge = await challengeRepository.getTeacherChallenge(userId, challengeId);
    if (!challenge) {
      throw new AppError(404, "CHALLENGE_NOT_FOUND", "Desafio não encontrado");
    }
    const participants = await challengeRepository.getChallengeParticipants(challengeId);
    return { challenge, participantes: participants };
  }

  const challenge = await challengeRepository.getStudentChallenge(userId, challengeId);
  if (!challenge) {
    throw new AppError(404, "CHALLENGE_NOT_FOUND", "Desafio não encontrado");
  }
  const participant = await challengeRepository.getStudentChallengeParticipants(
    challengeId,
    userId
  );
  return { challenge, participante: participant };
}

async function closeChallenge(teacherId, challengeId) {
  await requireRole(teacherId, "professor");
  const existing = await challengeRepository.getTeacherChallenge(teacherId, challengeId);
  if (!existing) {
    throw new AppError(404, "CHALLENGE_NOT_FOUND", "Desafio não encontrado");
  }
  if (existing.status === "encerrado") {
    throw new AppError(409, "CHALLENGE_ALREADY_CLOSED", "O desafio já está encerrado");
  }

  const closed = await challengeRepository.closeChallenge(teacherId, challengeId);
  if (!closed) {
    throw new AppError(409, "CHALLENGE_ALREADY_CLOSED", "O desafio já está encerrado");
  }
  return closed;
}

async function generateReportPdf(teacherId, challengeId, reportType) {
  await requireRole(teacherId, "professor");
  const report = await challengeRepository.getChallengeReportData(teacherId, challengeId);
  if (!report) {
    throw new AppError(404, "CHALLENGE_NOT_FOUND", "Desafio não encontrado");
  }
  const hasActiveAttempts = report.participants.some(
    (participant) => participant.status === "em_andamento"
  );
  const canReportProgress = report.challenge.status === "aberto"
    || (report.challenge.encerramento_tipo === "manual_completar" && hasActiveAttempts);
  if (reportType === "em_andamento" && !canReportProgress) {
    throw new AppError(
      409,
      "CHALLENGE_NOT_OPEN",
      "O relatório em andamento só está disponível para desafios abertos"
    );
  }
  if (reportType === "finalizado" && report.challenge.status !== "encerrado") {
    throw new AppError(
      409,
      "CHALLENGE_NOT_CLOSED",
      "Encerre o desafio para baixar o relatório finalizado"
    );
  }

  const progress = calculateProgress(report.participants);
  const aiUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
  const headers = {};
  if (process.env.AI_SERVICE_TOKEN) {
    headers["x-ai-service-token"] = process.env.AI_SERVICE_TOKEN;
  }

  try {
    const response = await axios.post(
      `${aiUrl}/pdf/challenge-report`,
      {
        challenge: report.challenge,
        report_type: reportType,
        progress_total: progress,
        participants: report.participants
      },
      {
        headers,
        responseType: "arraybuffer",
        timeout: 120000
      }
    );
    return Buffer.from(response.data);
  } catch (error) {
    if (error.response) {
      throw new AppError(502, "PDF_SERVICE_ERROR", "Não foi possível gerar o relatório PDF");
    }
    throw new AppError(503, "PDF_SERVICE_UNAVAILABLE", "Serviço de PDF indisponível");
  }
}

module.exports = {
  getOwnedQuizzes,
  createChallenge,
  listChallenges,
  getChallenge,
  closeChallenge,
  generateReportPdf,
  calculateProgress
};
