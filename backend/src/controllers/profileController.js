const authService = require("../services/authService");
const teacherConnectionService = require("../services/teacherConnectionService");
const { profileSchema, joinTeacherSchema } = require("../validators/authValidator");
const { AppError } = require("../middlewares/errorHandler");

async function getProfile(request, response, next) {
  try {
    const profile = await authService.getProfile(request.user.id);
    response.json({ user: profile });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(request, response, next) {
  try {
    const result = profileSchema.safeParse(request.body);

    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Dados inválidos", result.error.flatten());
    }

    const profile = await authService.updateProfile(request.user.id, result.data);
    response.json({ user: profile });
  } catch (error) {
    next(error);
  }
}

async function joinTeacher(request, response, next) {
  try {
    const result = joinTeacherSchema.safeParse(request.body);
    if (!result.success) {
      throw new AppError(422, "VALIDATION_ERROR", "Código de convite inválido", result.error.flatten());
    }
    const teacher = await teacherConnectionService.joinTeacher(
      request.user.id,
      result.data.codigo_convite
    );
    response.status(201).json({ teacher });
  } catch (error) {
    next(error);
  }
}

async function getTeachers(request, response, next) {
  try {
    const teachers = await teacherConnectionService.getTeachers(request.user.id);
    response.json({ teachers });
  } catch (error) {
    next(error);
  }
}

async function getStudents(request, response, next) {
  try {
    const students = await teacherConnectionService.getStudents(request.user.id);
    response.json({ students });
  } catch (error) {
    next(error);
  }
}

module.exports = { getProfile, updateProfile, joinTeacher, getTeachers, getStudents };
