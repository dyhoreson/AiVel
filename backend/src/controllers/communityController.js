const communityRepository = require("../repositories/communityRepository");
const communityService = require("../services/communityService");
const {
  publishSchema,
  searchSchema,
  reportSchema
} = require("../validators/communityValidator");
const { AppError } = require("../middlewares/errorHandler");

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
  }
  return result.data;
}

async function publish(request, response, next) {
  try {
    const data = validate(publishSchema, request.body);
    const quiz = await communityService.publishQuiz(
      request.user.id,
      request.params.quizId,
      data
    );
    response.json({ quiz });
  } catch (error) {
    next(error);
  }
}

async function unpublish(request, response, next) {
  try {
    const quiz = await communityService.unpublishQuiz(
      request.user.id,
      request.params.quizId
    );
    response.json({ quiz });
  } catch (error) {
    next(error);
  }
}

async function search(request, response, next) {
  try {
    const result = searchSchema.safeParse(request.query);
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Filtros inválidos", result.error.flatten());
    }
    const quizzes = await communityRepository.searchCommunity(result.data);
    response.json({ quizzes });
  } catch (error) {
    next(error);
  }
}

async function library(request, response, next) {
  try {
    const quizzes = await communityRepository.listLibrary(request.user.id);
    response.json({ quizzes });
  } catch (error) {
    next(error);
  }
}

async function save(request, response, next) {
  try {
    const saved = await communityService.saveQuiz(
      request.user.id,
      request.params.quizId
    );
    response.status(201).json({ saved });
  } catch (error) {
    next(error);
  }
}

async function removeSaved(request, response, next) {
  try {
    await communityRepository.removeSavedQuiz(
      request.user.id,
      request.params.quizId
    );
    response.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function report(request, response, next) {
  try {
    const data = validate(reportSchema, request.body);
    const report = await communityService.reportQuiz(
      request.user.id,
      request.params.quizId,
      data.motivo
    );
    response.status(201).json({ report });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  publish,
  unpublish,
  search,
  library,
  save,
  removeSaved,
  report
};
