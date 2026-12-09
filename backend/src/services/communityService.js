const crypto = require("crypto");
const communityRepository = require("../repositories/communityRepository");
const { AppError } = require("../middlewares/errorHandler");

async function publishQuiz(userId, quizId, data) {
  const quiz = await communityRepository.getOwnedQuiz(quizId, userId);
  if (!quiz) {
    throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz não encontrado");
  }
  if (quiz.status !== "pronto") {
    throw new AppError(409, "QUIZ_NOT_READY", "O quiz ainda não está pronto");
  }
  return communityRepository.publishQuiz(quizId, data);
}

async function unpublishQuiz(userId, quizId) {
  const quiz = await communityRepository.getOwnedQuiz(quizId, userId);
  if (!quiz) {
    throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz não encontrado");
  }
  await communityRepository.unpublishQuiz(quizId, userId);
  return { id: quizId, publico: false };
}

function shuffleQuestionIds(questionIds) {
  const result = [...questionIds];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const random = crypto.randomInt(index + 1);
    [result[index], result[random]] = [result[random], result[index]];
  }
  return result;
}

async function saveQuiz(userId, quizId) {
  const community = await communityRepository.searchCommunity({});
  if (!community.some((quiz) => quiz.id === quizId)) {
    const owned = await communityRepository.getOwnedQuiz(quizId, userId);
    if (!owned) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz não encontrado");
    }
  }
  return communityRepository.saveQuiz(userId, quizId);
}

async function reportQuiz(userId, quizId, motivo) {
  const community = await communityRepository.searchCommunity({});
  if (!community.some((quiz) => quiz.id === quizId)) {
    throw new AppError(404, "QUIZ_NOT_PUBLIC", "Somente quizzes públicos podem ser denunciados");
  }
  return communityRepository.reportQuiz(userId, quizId, motivo);
}

module.exports = {
  publishQuiz,
  unpublishQuiz,
  shuffleQuestionIds,
  saveQuiz,
  reportQuiz
};
