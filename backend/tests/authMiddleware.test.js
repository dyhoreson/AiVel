const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "teste-jwt-secreto";

const { authMiddleware } = require("../src/middlewares/authMiddleware");

test("autoriza token Bearer válido", () => {
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: "usuario-123" });
  const request = { headers: { authorization: `Bearer ${token}` } };
  let nextError;

  authMiddleware(request, {}, (error) => {
    nextError = error;
  });

  assert.equal(nextError, undefined);
  assert.equal(request.user.id, "usuario-123");
});

test("rejeita requisição sem token", () => {
  const request = { headers: {} };
  let nextError;

  authMiddleware(request, {}, (error) => {
    nextError = error;
  });

  assert.equal(nextError.status, 401);
  assert.equal(nextError.code, "UNAUTHORIZED");
});
