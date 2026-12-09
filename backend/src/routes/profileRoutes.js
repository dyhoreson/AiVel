const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const profileController = require("../controllers/profileController");

const router = express.Router();

router.use(authMiddleware);
router.get("/me", profileController.getProfile);
router.put("/me", profileController.updateProfile);
router.get("/teachers", profileController.getTeachers);
router.post("/teachers/join", profileController.joinTeacher);
router.get("/students", profileController.getStudents);

module.exports = router;
