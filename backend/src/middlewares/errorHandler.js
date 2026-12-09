class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function errorHandler(error, _request, response, _next) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return response.status(413).json({
      error: {
        code: "FILE_TOO_LARGE",
        message: "O arquivo excede 20 MB"
      }
    });
  }

  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    return response.status(422).json({
      error: {
        code: "INVALID_UPLOAD_FIELD",
        message: "Use o campo file no envio multipart"
      }
    });
  }
  if (error instanceof AppError) {
    return response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details
      }
    });
  }

  if (error.code === "23505") {
    return response.status(409).json({
      error: {
        code: "EMAIL_ALREADY_EXISTS",
        message: "Este e-mail já está cadastrado"
      }
    });
  }

  console.error(error);
  return response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Erro interno do servidor"
    }
  });
}

module.exports = { AppError, errorHandler };
