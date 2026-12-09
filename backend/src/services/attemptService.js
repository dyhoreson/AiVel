const crypto = require("crypto");
const axios = require("axios");

const database = require("../config/database");
const attemptRepository = require("../repositories/attemptRepository");
const { AppError } = require("../middlewares/errorHandler");

function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = crypto.randomInt(index + 1);
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function roundScore(correct, total) {
  if (!total) return 0;
  return Number(((correct / total) * 100).toFixed(2));
}

function parseStoredJson(value, fallback) {
  if (value && typeof value === "object") return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch (_error) {
      return fallback;
    }
  }
  return fallback;
}

function buildAttemptContent(rows, options, existingAttempt = null) {
  const grouped = new Map();

  for (const row of rows) {
    if (!grouped.has(row.questao_id)) {
      grouped.set(row.questao_id, {
        id: row.questao_id,
        enunciado: row.enunciado,
        explicacao: row.explicacao,
        alternativas: []
      });
    }
    if (row.alternativa_id) {
      grouped.get(row.questao_id).alternativas.push({
        id: row.alternativa_id,
        identificador: row.identificador,
        texto: row.texto,
        correta: row.correta
      });
    }
  }

  const storedQuestionOrder = parseStoredJson(existingAttempt?.ordem_questoes, null);
  const storedAlternativeOrder = parseStoredJson(existingAttempt?.ordem_alternativas, {});
  const questionOrder = storedQuestionOrder || shuffle([...grouped.keys()]);
  const alternativeOrder = {};
  const questions = [];

  for (const questionId of questionOrder) {
    const question = grouped.get(questionId);
    if (!question) continue;

    const savedOrder = storedAlternativeOrder[questionId];
    let alternatives;
    if (Array.isArray(savedOrder)) {
      const positions = new Map(savedOrder.map((id, index) => [id, index]));
      alternatives = [...question.alternativas].sort(
        (a, b) => (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity)
      );
    } else if (options.embaralhar_alternativas) {
      alternatives = shuffle(question.alternativas);
    } else {
      alternatives = [...question.alternativas].sort((a, b) =>
        a.identificador.localeCompare(b.identificador)
      );
    }

    alternativeOrder[questionId] = alternatives.map((alternative) => alternative.id);
    questions.push({
      id: question.id,
      enunciado: question.enunciado,
      alternativas: alternatives.map(({ id, identificador, texto }) => ({
        id,
        identificador,
        texto
      }))
    });
  }

  return { questionOrder, alternativeOrder, questions };
}

function validateAnswers(rows, answers, requireAll = false) {
  const alternativesByQuestion = new Map();
  for (const row of rows) {
    if (!alternativesByQuestion.has(row.questao_id)) {
      alternativesByQuestion.set(row.questao_id, new Map());
    }
    if (row.alternativa_id) {
      alternativesByQuestion.get(row.questao_id).set(row.alternativa_id, row.correta);
    }
  }

  const seenQuestions = new Set();
  const responses = [];
  for (const answer of answers) {
    if (seenQuestions.has(answer.questao_id)) {
      throw new AppError(422, "DUPLICATE_ANSWER", "Questão respondida mais de uma vez");
    }
    seenQuestions.add(answer.questao_id);

    const alternatives = alternativesByQuestion.get(answer.questao_id);
    if (!alternatives || !alternatives.has(answer.alternativa_id)) {
      throw new AppError(
        422,
        "INVALID_ANSWER",
        "Alternativa não pertence à questão informada"
      );
    }
    responses.push({
      questaoId: answer.questao_id,
      alternativaId: answer.alternativa_id,
      correct: alternatives.get(answer.alternativa_id) === true
    });
  }

  if (requireAll && responses.length !== alternativesByQuestion.size) {
    throw new AppError(
      422,
      "INCOMPLETE_ATTEMPT",
      "Todas as questões devem ser respondidas"
    );
  }
  return { responses, totalQuestions: alternativesByQuestion.size };
}

function canRespondToChallenge(attempt, challenge, now = Date.now()) {
  if (!challenge) return false;
  if (challenge.encerramento_tipo === "manual_completar") {
    if (challenge.status !== "encerrado") return true;
    return Boolean(
      challenge.encerrado_em
      && new Date(attempt.iniciada_em).getTime() <= new Date(challenge.encerrado_em).getTime()
    );
  }
  if (challenge.status === "encerrado") return false;
  if (challenge.encerramento_tipo === "prazo") {
    return new Date(challenge.data_limite).getTime() > now;
  }
  return challenge.encerramento_tipo === "manual_bloquear";
}

async function ensureChallengeAllowsResponses(attempt, executor) {
  if (!attempt.desafio_id) return;

  const challenge = await attemptRepository.getChallengeState(
    attempt.desafio_id,
    executor,
    true
  );
  if (!challenge) {
    throw new AppError(409, "CHALLENGE_UNAVAILABLE", "O desafio não está disponível");
  }
  if (!canRespondToChallenge(attempt, challenge)) {
    throw new AppError(409, "CHALLENGE_CLOSED", "O desafio não aceita mais respostas");
  }
}

function attemptResponse(attempt, quiz, content, respostas = []) {
  return {
    attemptId: attempt.id,
    quizId: attempt.quiz_id,
    titulo: quiz.titulo,
    iniciadaEm: attempt.iniciada_em,
    questoes: content.questions,
    respostas
  };
}

async function startAttempt(userId, quizId, options) {
  const quiz = await attemptRepository.getAccessibleQuiz(quizId, userId);
  if (!quiz) {
    throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz não encontrado");
  }

  const rows = await attemptRepository.getQuizQuestions(quizId);
  const content = buildAttemptContent(rows, options);
  const pool = database.pool;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const attempt = await attemptRepository.createAttempt(client, {
      userId,
      quizId,
      totalQuestions: content.questions.length,
      questionOrder: content.questionOrder,
      alternativeOrder: content.alternativeOrder
    });
    await client.query(
      `INSERT INTO sessoes_estudo (usuario_id, tentativa_id)
       VALUES ($1, $2)`,
      [userId, attempt.id]
    );
    await client.query("COMMIT");

    return attemptResponse(attempt, quiz, content);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function startChallengeAttempt(userId, challengeId, options) {
  const client = await database.pool.connect();
  try {
    await client.query("BEGIN");
    const challenge = await attemptRepository.getChallengeForStudent(
      challengeId,
      userId,
      client,
      true
    );
    if (!challenge) {
      throw new AppError(404, "CHALLENGE_NOT_FOUND", "Desafio não encontrado");
    }
    const existingAttempt = await attemptRepository.getChallengeAttempt(
      client,
      challengeId,
      userId
    );
    const deadlinePassed = challenge.encerramento_tipo === "prazo"
      && new Date(challenge.data_limite).getTime() <= Date.now();
    const canFinishExisting = challenge.encerramento_tipo === "manual_completar"
      && challenge.status === "encerrado"
      && existingAttempt
      && !existingAttempt.finalizada_em
      && new Date(existingAttempt.iniciada_em).getTime()
        <= new Date(challenge.encerrado_em).getTime();
    if ((challenge.status !== "aberto" || deadlinePassed) && !canFinishExisting) {
      throw new AppError(409, "CHALLENGE_CLOSED", "O desafio está encerrado");
    }

    if (existingAttempt?.finalizada_em) {
      throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Este desafio já foi concluído");
    }

    const rows = await attemptRepository.getQuizQuestions(challenge.quiz_id, client);
    const content = buildAttemptContent(rows, options, existingAttempt);
    let attempt = existingAttempt;

    if (!attempt) {
      attempt = await attemptRepository.createAttempt(client, {
        userId,
        quizId: challenge.quiz_id,
        challengeId,
        totalQuestions: content.questions.length,
        questionOrder: content.questionOrder,
        alternativeOrder: content.alternativeOrder
      });
      await client.query(
        `INSERT INTO sessoes_estudo (usuario_id, tentativa_id)
         VALUES ($1, $2)`,
        [userId, attempt.id]
      );
    }

    const respostas = existingAttempt
      ? await attemptRepository.getAttemptResponses(attempt.id, client)
      : [];
    await client.query("COMMIT");
    return attemptResponse(attempt, challenge, content, respostas);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function saveAttemptAnswers(userId, attemptId, answers) {
  const attempt = await attemptRepository.getAttempt(attemptId, userId);
  if (!attempt) {
    throw new AppError(404, "ATTEMPT_NOT_FOUND", "Tentativa não encontrada");
  }
  if (attempt.finalizada_em) {
    throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Tentativa já finalizada");
  }

  const rows = await attemptRepository.getQuizQuestions(attempt.quiz_id);
  const validated = validateAnswers(rows, answers);
  const client = await database.pool.connect();

  try {
    await client.query("BEGIN");
    await ensureChallengeAllowsResponses(attempt, client);
    const lockedAttempt = await attemptRepository.getAttempt(
      attemptId,
      userId,
      client,
      true
    );
    if (!lockedAttempt || lockedAttempt.finalizada_em) {
      throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Tentativa já finalizada");
    }
    await attemptRepository.saveResponses(client, attemptId, validated.responses);
    const answered = await attemptRepository.countAttemptResponses(attemptId, client);
    await client.query("COMMIT");
    return {
      attemptId,
      questoesRespondidas: answered,
      totalQuestoes: validated.totalQuestions,
      progresso: roundScore(answered, validated.totalQuestions)
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function submitAttempt(userId, attemptId, answers, durationSeconds) {
  const attempt = await attemptRepository.getAttempt(attemptId, userId);
  if (!attempt) {
    throw new AppError(404, "ATTEMPT_NOT_FOUND", "Tentativa não encontrada");
  }
  if (attempt.finalizada_em) {
    throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Tentativa já finalizada");
  }

  const rows = await attemptRepository.getQuizQuestions(attempt.quiz_id);
  const validated = validateAnswers(rows, answers, true);
  const correctionResponses = validated.responses;

  const correct = correctionResponses.filter((response) => response.correct).length;
  const incorrect = correctionResponses.length - correct;
  const note = roundScore(correct, correctionResponses.length);
  const pool = database.pool;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await ensureChallengeAllowsResponses(attempt, client);
    const lockedAttempt = await attemptRepository.getAttempt(
      attemptId,
      userId,
      client,
      true
    );
    if (!lockedAttempt || lockedAttempt.finalizada_em) {
      throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Tentativa já finalizada");
    }
    const finalized = await attemptRepository.finalizeAttempt(client, {
      attemptId,
      note,
      correct,
      incorrect,
      durationSeconds: Number.isFinite(durationSeconds) ? Math.max(0, durationSeconds) : 0,
      responses: correctionResponses
    });
    if (!finalized) {
      throw new AppError(409, "ATTEMPT_ALREADY_FINISHED", "Tentativa já finalizada");
    }
    await client.query(
      `UPDATE sessoes_estudo
       SET fim_em = NOW(), duracao_segundos = GREATEST(0, $2),
           ultima_atividade_em = NOW()
       WHERE tentativa_id = $1`,
      [attemptId, durationSeconds]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    attemptId,
    nota: note,
    totalQuestoes: correctionResponses.length,
    totalAcertos: correct,
    totalErros: incorrect
  };
}

async function getCorrection(userId, attemptId) {
  const result = await attemptRepository.getAttemptForCorrection(attemptId, userId);
  if (!result) {
    throw new AppError(404, "ATTEMPT_NOT_FOUND", "Tentativa não encontrada");
  }
  if (!result.attempt.finalizada_em) {
    throw new AppError(409, "ATTEMPT_NOT_FINISHED", "A tentativa ainda não foi finalizada");
  }
  return result;
}

async function getStats(userId) {
  const stats = await attemptRepository.getStats(userId);
  return {
    quizzesRespondidos: stats.quizzes_respondidos,
    pontosAcumulados: Number(stats.pontos_acumulados),
    mediaGeral: Number(stats.media_geral),
    tempoSegundos: stats.tempo_segundos
  };
}

async function generatePdf(userId, attemptId) {
  const correction = await getCorrection(userId, attemptId);

  const aiUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
  const headers = {};
  if (process.env.AI_SERVICE_TOKEN) {
    headers["x-ai-service-token"] = process.env.AI_SERVICE_TOKEN;
  }

  try {
    const response = await axios.post(
      `${aiUrl}/pdf/correction`,
      {
        quiz: correction.quiz,
        attempt: correction.attempt,
        responses: correction.responses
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
      throw new AppError(502, "PDF_SERVICE_ERROR", "Não foi possível gerar o PDF");
    }
    throw new AppError(503, "PDF_SERVICE_UNAVAILABLE", "Serviço de PDF indisponível");
  }
}

module.exports = {
  startAttempt,
  startChallengeAttempt,
  saveAttemptAnswers,
  submitAttempt,
  getCorrection,
  getStats,
  generatePdf,
  roundScore,
  shuffle,
  canRespondToChallenge
};
