const database = require("../config/database");

async function createUser({ nome, email, senhaHash, tipoUsuario, codigoConvite }) {
  const result = await database.query(
    `INSERT INTO usuarios (nome, email, senha_hash, tipo_usuario, codigo_convite)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nome, email, tipo_usuario, codigo_convite, codigo_aluno,
               criado_em, atualizado_em`,
    [nome, email, senhaHash, tipoUsuario, codigoConvite]
  );

  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await database.query(
    `SELECT id, nome, email, senha_hash, tipo_usuario, codigo_convite, codigo_aluno,
            criado_em, atualizado_em
     FROM usuarios
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] || null;
}

async function findUserById(id) {
  const result = await database.query(
    `SELECT id, nome, email, tipo_usuario, codigo_convite, codigo_aluno,
            criado_em, atualizado_em
     FROM usuarios
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

async function updateUserName(id, nome) {
  const result = await database.query(
    `UPDATE usuarios
     SET nome = $2, atualizado_em = NOW()
     WHERE id = $1
     RETURNING id, nome, email, tipo_usuario, codigo_convite, codigo_aluno,
               criado_em, atualizado_em`,
    [id, nome]
  );

  return result.rows[0] || null;
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserName
};
