const generationService = require("../services/generationService");
const { generationSchema } = require("../validators/generationValidator");
const { AppError } = require("../middlewares/errorHandler");

async function generate(request, response, next) {
  try {
    const quantityResult = generationSchema.safeParse({
      quantity: request.query.quantity
    });

    if (!quantityResult.success) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "Quantidade deve ser 50, 75 ou 100",
        quantityResult.error.flatten()
      );
    }

    const result = await generationService.generateQuiz(
      request.user.id,
      request.file,
      quantityResult.data.quantity
    );

    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function getDocument(request, response, next) {
  try {
    const document = await generationService.getDocument(
      request.user.id,
      request.params.documentId
    );
    response.json({ document });
  } catch (error) {
    next(error);
  }
}

async function getQuiz(request, response, next) {
  try {
    const quiz = await generationService.getQuiz(
      request.user.id,
      request.params.quizId
    );
    response.json({ quiz });
  } catch (error) {
    next(error);
  }
}

module.exports = { generate, getDocument, getQuiz };
