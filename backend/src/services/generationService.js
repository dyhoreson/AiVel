const crypto = require("crypto");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");

const database = require("../config/database");
const generationRepository = require("../repositories/generationRepository");
const { aiResultSchema } = require("../validators/generationValidator");
const { AppError } = require("../middlewares/errorHandler");

const ALLOWED = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"]
};

function validateFile(file) {
  if (!file) {
    throw new AppError(422, "FILE_REQUIRED", "Arquivo não informado");
  }

  const extension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = ALLOWED[file.mimetype];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    throw new AppError(422, "INVALID_FILE_TYPE", "Formato de arquivo não suportado");
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new AppError(413, "FILE_TOO_LARGE", "O arquivo excede 20 MB");
  }

  if (file.mimetype === "application/pdf" && !file.buffer.subarray(0, 4).equals(Buffer.from("%PDF"))) {
    throw new AppError(422, "INVALID_FILE_CONTENT", "Conteúdo PDF inválido");
  }

  if (file.mimetype !== "application/pdf") {
    const zipSignature = file.buffer.subarray(0, 4);
    if (!zipSignature.equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
      throw new AppError(422, "INVALID_FILE_CONTENT", "Conteúdo DOCX, XLSX ou PPTX inválido");
    }
  }
}

async function requestGeneration(file, quantity) {
  const form = new FormData();
  form.append("file", file.buffer, {
    filename: file.originalname,
    contentType: file.mimetype
  });

  const aiUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
  const headers = {
    ...form.getHeaders()
  };

  if (process.env.AI_SERVICE_TOKEN) {
    headers["x-ai-service-token"] = process.env.AI_SERVICE_TOKEN;
  }

  let response;

  try {
    response = await axios.post(
      `${aiUrl}/generate?quantity=${quantity}`,
      form,
      { headers, timeout: 120000, maxContentLength: Infinity, maxBodyLength: Infinity }
    );
  } catch (error) {
    if (error.response) {
      const detail = error.response.data?.detail || "Falha no serviço de IA";
      throw new AppError(error.response.status === 503 ? 503 : 502, "AI_SERVICE_ERROR", detail);
    }
    throw new AppError(503, "AI_SERVICE_UNAVAILABLE", "Serviço de IA indisponível");
  }

  const parsed = aiResultSchema.safeParse(response.data?.resultado);

  if (!parsed.success) {
    throw new AppError(502, "INVALID_AI_RESPONSE", "Resposta da IA inválida");
  }

  if (parsed.data.questoes.length !== quantity) {
    throw new AppError(
      422,
      "INSUFFICIENT_QUESTIONS",
      `A IA retornou ${parsed.data.questoes.length} questões; eram esperadas ${quantity}`
    );
  }

  const idsValidos = parsed.data.questoes.every((question) => {
    const ids = question.alternativas.map((alternative) => alternative.id);
    return new Set(ids).size === 5 && ["A", "B", "C", "D", "E"].every((id) => ids.includes(id));
  });

  if (!idsValidos) {
    throw new AppError(502, "INVALID_AI_RESPONSE", "Alternativas inválidas na resposta da IA");
  }

  return parsed.data;
}

async function generateQuiz(userId, file, quantity) {
  validateFile(file);

  const extension = path.extname(file.originalname).toLowerCase();
  const internalName = `${crypto.randomUUID()}${extension}`;
  const internalPath = `uploads/${userId}/${internalName}`;

  const pool = database.pool;
  const client = await pool.connect();
  let document;

  try {
    await client.query("BEGIN");
    document = await generationRepository.createDocument(client, {
      userId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      internalPath
    });
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }

  try {
    const result = await requestGeneration(file, quantity);

    await client.query("BEGIN");
    const quiz = await generationRepository.createGeneratedQuiz(client, {
      userId,
      documentId: document.id,
      quantity,
      result
    });
    await generationRepository.updateDocumentStatus(client, document.id, "concluido");
    await client.query("COMMIT");

    return {
      document,
      quiz
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    const statusClient = await pool.connect();
    try {
      await statusClient.query("BEGIN");
      await generationRepository.updateDocumentStatus(statusClient, document.id, "erro");
      await statusClient.query("COMMIT");
    } catch (_statusError) {
      await statusClient.query("ROLLBACK").catch(() => {});
    } finally {
      statusClient.release();
    }

    throw error;
  } finally {
    client.release();
  }
}

async function getDocument(userId, documentId) {
  const document = await generationRepository.findDocumentById(documentId, userId);
  if (!document) {
    throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento não encontrado");
  }
  return document;
}

async function getQuiz(userId, quizId) {
  const quiz = await generationRepository.findQuizById(quizId, userId);
  if (!quiz) {
    throw new AppError(404, "QUIZ_NOT_FOUND", "Quiz não encontrado");
  }
  return quiz;
}

module.exports = {
  generateQuiz,
  getDocument,
  getQuiz,
  validateFile,
  requestGeneration
};
