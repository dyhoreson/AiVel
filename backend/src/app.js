require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const generationRoutes = require("./routes/generationRoutes");
const quizRoutes = require("./routes/quizRoutes");
const communityRoutes = require("./routes/communityRoutes");
const attemptRoutes = require("./routes/attemptRoutes");
const challengeRoutes = require("./routes/challengeRoutes");
const classRoutes = require("./routes/classRoutes");
const { errorHandler } = require("./middlewares/errorHandler");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false
  })
);

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "aivel-backend" });
});

app.use("/auth", authRoutes);
app.use("/profile", profileRoutes);
app.use("/documents", generationRoutes);
app.use("/quizzes", quizRoutes);
app.use("/community", communityRoutes);
app.use("/attempts", attemptRoutes);
app.use("/challenges", challengeRoutes);
app.use("/classes", classRoutes);

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Rota não encontrada"
    }
  });
});

app.use(errorHandler);

module.exports = app;

