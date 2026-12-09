const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const communityController = require("../controllers/communityController");

const router = express.Router();

router.get("/", communityController.search);
router.use(authMiddleware);
router.get("/library", communityController.library);
router.post("/quizzes/:quizId/save", communityController.save);
router.delete("/quizzes/:quizId/save", communityController.removeSaved);
router.post("/quizzes/:quizId/report", communityController.report);
router.put("/quizzes/:quizId/publish", communityController.publish);
router.delete("/quizzes/:quizId/publish", communityController.unpublish);

module.exports = router;
