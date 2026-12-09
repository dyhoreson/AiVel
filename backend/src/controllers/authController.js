const authService = require("../services/authService");
const { registerSchema, loginSchema } = require("../validators/authValidator");
const { AppError } = require("../middlewares/errorHandler");

function validate(schema, body) {
  const result = schema.safeParse(body);

  if (!result.success) {
    throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
  }

  return result.data;
}

async function register(request, response, next) {
  try {
    const data = validate(registerSchema, request.body);
    const result = await authService.register(data);
    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function login(request, response, next) {
  try {
    const data = validate(loginSchema, request.body);
    const result = await authService.login(data);
    response.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login };
