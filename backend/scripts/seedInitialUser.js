require("dotenv").config();

const bcrypt = require("bcryptjs");
const database = require("../src/config/database");

async function seedInitialUser() {
  const nome = process.env.INITIAL_USER_NAME || "Teste";
  const email = process.env.INITIAL_USER_EMAIL?.trim().toLowerCase();
  const senha = process.env.INITIAL_USER_PASSWORD;

  if (!email || !senha) {
    throw new Error(
      "Defina INITIAL_USER_EMAIL e INITIAL_USER_PASSWORD para criar o usuário inicial."
    );
  }

  const senhaHash = await bcrypt.hash(senha, 12);
  const inserted = await database.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [nome, email, senhaHash]
  );

  if (inserted.rowCount > 0) {
    console.log("Usuário inicial criado.");
    return;
  }

  const existing = await database.query(
    "SELECT senha_hash FROM usuarios WHERE email = $1",
    [email]
  );

  if (existing.rowCount === 0) {
    throw new Error("Não foi possível confirmar a criação do usuário inicial.");
  }

  if (!(await bcrypt.compare(senha, existing.rows[0].senha_hash))) {
    throw new Error(
      "Já existe um usuário com esse e-mail e a senha não foi alterada."
    );
  }

  console.log("Usuário inicial já existe e a senha foi confirmada.");
}

seedInitialUser()
  .catch((error) => {
    console.error(`Falha ao criar usuário inicial: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => database.pool.end());
