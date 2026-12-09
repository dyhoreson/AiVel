const classService = require("../services/classService");
const {
  createClassSchema,
  studentCodeSchema,
  classIdSchema,
  studentIdSchema,
  inviteTokenSchema
} = require("../validators/classValidator");
const { AppError } = require("../middlewares/errorHandler");

function parse(schema, value, message) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(422, "VALIDATION_ERROR", message, result.error.flatten());
  }
  return result.data;
}

async function list(request, response, next) {
  try {
    response.json(await classService.listClasses(request.user.id));
  } catch (error) {
    next(error);
  }
}

async function create(request, response, next) {
  try {
    const data = parse(createClassSchema, request.body, "Dados da turma inválidos");
    const turma = await classService.createClass(request.user.id, data);
    response.status(201).json({ turma });
  } catch (error) {
    next(error);
  }
}

async function details(request, response, next) {
  try {
    const id = parse(classIdSchema, request.params.id, "Identificador de turma inválido");
    response.json(await classService.getClass(request.user.id, id));
  } catch (error) {
    next(error);
  }
}

async function addStudent(request, response, next) {
  try {
    const id = parse(classIdSchema, request.params.id, "Identificador de turma inválido");
    const data = parse(studentCodeSchema, request.body, "ID de estudante inválido");
    const result = await classService.addStudentByCode(
      request.user.id,
      id,
      data.codigo_aluno
    );
    response.status(result.added ? 201 : 200).json({
      estudante: result.student,
      added: result.added
    });
  } catch (error) {
    next(error);
  }
}

async function removeStudent(request, response, next) {
  try {
    const classId = parse(classIdSchema, request.params.id, "Identificador de turma inválido");
    const studentId = parse(
      studentIdSchema,
      request.params.studentId,
      "Identificador de estudante inválido"
    );
    await classService.removeStudent(request.user.id, classId, studentId);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function join(request, response, next) {
  try {
    const token = parse(
      inviteTokenSchema,
      request.params.token,
      "Token de convite inválido"
    );
    const result = await classService.joinByInvite(request.user.id, token);
    response.status(result.added ? 201 : 200).json({ turma: result.turma });
  } catch (error) {
    next(error);
  }
}

async function remove(request, response, next) {
  try {
    const id = parse(classIdSchema, request.params.id, "Identificador de turma inválido");
    await classService.deleteClass(request.user.id, id);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}

module.exports = { list, create, details, addStudent, removeStudent, join, remove };
