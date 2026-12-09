const attemptService = require("../services/attemptService");
const attemptRepository = require("../repositories/attemptRepository");
const {
  startAttemptSchema,
  submitAttemptSchema,
  saveAttemptSchema
} = require("../validators/attemptValidator");
const { AppError } = require("../middlewares/errorHandler");

async function start(request, response, next) {
  try {
    const result = startAttemptSchema.safeParse(request.body || {});
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }
    const attempt = await attemptService.startAttempt(
      request.user.id,
      request.params.quizId,
      result.data
    );
    response.status(201).json({ attempt });
  } catch (error) {
    next(error);
  }
}

async function submit(request, response, next) {
  try {
    const result = submitAttemptSchema.safeParse(request.body);
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }
    const duration = Number(request.body.duracao_segundos || 0);
    const submitted = await attemptService.submitAttempt(
      request.user.id,
      request.params.attemptId,
      result.data.respostas,
      duration
    );
    response.json({ resultado: submitted });
  } catch (error) {
    next(error);
  }
}

async function save(request, response, next) {
  try {
    const result = saveAttemptSchema.safeParse(request.body);
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }
    const progress = await attemptService.saveAttemptAnswers(
      request.user.id,
      request.params.attemptId,
      result.data.respostas
    );
    response.json({ progress });
  } catch (error) {
    next(error);
  }
}

async function correction(request, response, next) {
  try {
    const correction = await attemptService.getCorrection(
      request.user.id,
      request.params.attemptId
    );
    response.json({ correction });
  } catch (error) {
    next(error);
  }
}

async function pdf(request, response, next) {
  try {
    const pdf = await attemptService.generatePdf(
      request.user.id,
      request.params.attemptId
    );
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", "inline; filename=\"correcao-aivel.pdf\"");
    response.send(pdf);
  } catch (error) {
    next(error);
  }
}

async function stats(request, response, next) {
  try {
    const stats = await attemptService.getStats(request.user.id);
    response.json({ stats });
  } catch (error) {
    next(error);
  }
}

module.exports = { start, submit, save, correction, pdf, stats };
