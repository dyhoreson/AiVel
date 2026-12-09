const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const classController = require("../controllers/classController");

const router = express.Router();

router.use(authMiddleware);
router.get("/", classController.list);
router.post("/", classController.create);
router.post("/join/:token", classController.join);
router.get("/:id", classController.details);
router.post("/:id/students", classController.addStudent);
router.delete("/:id/students/:studentId", classController.removeStudent);
router.delete("/:id", classController.remove);

module.exports = router;
