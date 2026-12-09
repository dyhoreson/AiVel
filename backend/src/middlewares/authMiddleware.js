const jwt = require("jsonwebtoken");
const { AppError } = require("./errorHandler");

function authMiddleware(request, _response, next) {
  const authorization = request.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return next(new AppError(401, "UNAUTHORIZED", "Token não informado"));
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    request.user = { id: payload.sub };
    return next();
  } catch (_error) {
    return next(new AppError(401, "INVALID_TOKEN", "Token inválido ou expirado"));
  }
}

module.exports = { authMiddleware };
