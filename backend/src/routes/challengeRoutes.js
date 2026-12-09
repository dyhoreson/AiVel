const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const challengeController = require("../controllers/challengeController");

const router = express.Router();

router.use(authMiddleware);
router.get("/quizzes", challengeController.quizzes);
router.get("/", challengeController.list);
router.post("/", challengeController.create);
router.get("/:id", challengeController.details);
router.post("/:id/start", challengeController.start);
router.post("/:id/close", challengeController.close);
router.get("/:id/report/:type", challengeController.report);

module.exports = router;
