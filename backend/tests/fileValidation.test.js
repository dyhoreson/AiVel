const test = require("node:test");
const assert = require("node:assert/strict");

const { validateFile } = require("../src/services/generationService");
const { AppError } = require("../src/middlewares/errorHandler");

test("rejeita arquivo ausente", () => {
  assert.throws(
    () => validateFile(null),
    (error) => error instanceof AppError && error.code === "FILE_REQUIRED"
  );
});

test("rejeita extensão não permitida", () => {
  assert.throws(
    () => validateFile({
      originalname: "material.exe",
      mimetype: "application/octet-stream",
      size: 100,
      buffer: Buffer.from("teste")
    }),
    (error) => error instanceof AppError && error.code === "INVALID_FILE_TYPE"
  );
});

test("rejeita PDF sem assinatura", () => {
  assert.throws(
    () => validateFile({
      originalname: "material.pdf",
      mimetype: "application/pdf",
      size: 100,
      buffer: Buffer.from("arquivo falso")
    }),
    (error) => error instanceof AppError && error.code === "INVALID_FILE_CONTENT"
  );
});

test("rejeita arquivo maior que 20 MB", () => {
  assert.throws(
    () => validateFile({
      originalname: "material.pdf",
      mimetype: "application/pdf",
      size: 20 * 1024 * 1024 + 1,
      buffer: Buffer.from("%PDF")
    }),
    (error) => error instanceof AppError && error.code === "FILE_TOO_LARGE"
  );
});
