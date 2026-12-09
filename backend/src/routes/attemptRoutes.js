const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const attemptController = require("../controllers/attemptController");

const router = express.Router();

router.use(authMiddleware);
router.post("/quizzes/:quizId/start", attemptController.start);
router.put("/:attemptId/answers", attemptController.save);
router.post("/:attemptId/submit", attemptController.submit);
router.get("/:attemptId/correction", attemptController.correction);
router.get("/:attemptId/pdf", attemptController.pdf);
router.get("/stats", attemptController.stats);

module.exports = router;
