const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const userRepository = require("../repositories/userRepository");
const { AppError } = require("../middlewares/errorHandler");

function createToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

function publicUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    tipoUsuario: user.tipo_usuario,
    codigoConvite: user.codigo_convite,
    codigoAluno: user.tipo_usuario === "estudante" ? user.codigo_aluno : null,
    criadoEm: user.criado_em,
    atualizadoEm: user.atualizado_em
  };
}

async function register(data) {
  const senhaHash = await bcrypt.hash(data.senha, 12);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const user = await userRepository.createUser({
        nome: data.nome,
        email: data.email,
        senhaHash,
        tipoUsuario: data.tipo_usuario,
        codigoConvite: data.tipo_usuario === "professor"
          ? crypto.randomBytes(12).toString("hex").toUpperCase()
          : null
      });

      return {
        user: publicUser(user),
        token: createToken(user.id)
      };
    } catch (error) {
      if (error.code === "23505" && error.constraint === "idx_usuarios_codigo_convite") {
        continue;
      }
      if (error.code === "23505" && error.constraint === "usuarios_email_key") {
        throw new AppError(409, "EMAIL_ALREADY_EXISTS", "Este e-mail já está cadastrado");
      }
      throw error;
    }
  }

  throw new AppError(503, "INVITE_CODE_UNAVAILABLE", "Não foi possível gerar um código de convite");
}

async function login(data) {
  const user = await userRepository.findUserByEmail(data.email);

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos");
  }

  const senhaCorreta = await bcrypt.compare(data.senha, user.senha_hash);

  if (!senhaCorreta) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos");
  }

  return {
    user: publicUser(user),
    token: createToken(user.id)
  };
}

async function getProfile(userId) {
  const user = await userRepository.findUserById(userId);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }

  return publicUser(user);
}

async function updateProfile(userId, data) {
  const user = await userRepository.updateUserName(userId, data.nome);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  }

  return publicUser(user);
}

module.exports = { register, login, getProfile, updateProfile };
