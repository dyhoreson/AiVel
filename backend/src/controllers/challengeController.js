const challengeService = require("../services/challengeService");
const attemptService = require("../services/attemptService");
const { startAttemptSchema } = require("../validators/attemptValidator");
const { z } = require("zod");
const { createChallengeSchema, challengeIdSchema } = require("../validators/challengeValidator");
const { AppError } = require("../middlewares/errorHandler");

async function quizzes(request, response, next) {
  try {
    const quizzes = await challengeService.getOwnedQuizzes(request.user.id);
    response.json({ quizzes });
  } catch (error) {
    next(error);
  }
}

async function create(request, response, next) {
  try {
    const result = createChallengeSchema.safeParse(request.body);
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }
    const challenge = await challengeService.createChallenge(request.user.id, result.data);
    response.status(201).json({ challenge });
  } catch (error) {
    next(error);
  }
}

async function list(request, response, next) {
  try {
    const result = await challengeService.listChallenges(request.user.id);
    response.json(result);
  } catch (error) {
    next(error);
  }
}

async function details(request, response, next) {
  try {
    const id = challengeIdSchema.safeParse(request.params.id);
    if (!id.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Identificador de desafio inválido");
    }
    const result = await challengeService.getChallenge(request.user.id, id.data);
    response.json(result);
  } catch (error) {
    next(error);
  }
}

async function close(request, response, next) {
  try {
    const id = challengeIdSchema.safeParse(request.params.id);
    if (!id.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Identificador de desafio inválido");
    }
    const challenge = await challengeService.closeChallenge(request.user.id, id.data);
    response.json({ challenge });
  } catch (error) {
    next(error);
  }
}

async function start(request, response, next) {
  try {
    const id = challengeIdSchema.safeParse(request.params.id);
    if (!id.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Identificador de desafio inválido");
    }
    const result = startAttemptSchema.safeParse(request.body || {});
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }
    const attempt = await attemptService.startChallengeAttempt(
      request.user.id,
      id.data,
      result.data
    );
    response.status(201).json({ attempt });
  } catch (error) {
    next(error);
  }
}

async function report(request, response, next) {
  try {
    const id = challengeIdSchema.safeParse(request.params.id);
    const type = z.enum(["em_andamento", "finalizado"]).safeParse(request.params.type);
    if (!id.success || !type.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Identificador ou tipo de relatório inválido");
    }
    const pdf = await challengeService.generateReportPdf(
      request.user.id,
      id.data,
      type.data
    );
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="relatorio-desafio-${id.data}-${type.data}.pdf"`
    );
    response.send(pdf);
  } catch (error) {
    next(error);
  }
}

module.exports = { quizzes, create, list, details, close, start, report };
