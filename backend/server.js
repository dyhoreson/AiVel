require("dotenv").config();

const app = require("./src/app");

const port = Number(process.env.PORT || 3000);

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET não configurada");
  process.exit(1);
}

app.listen(port, () => {
  console.log(`AIVEL backend rodando na porta ${port}`);
});

