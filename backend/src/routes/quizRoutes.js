const express = require("express");

const { authMiddleware } = require("../middlewares/authMiddleware");
const generationController = require("../controllers/generationController");

const router = express.Router();

router.use(authMiddleware);
router.get("/:quizId", generationController.getQuiz);

module.exports = router;
