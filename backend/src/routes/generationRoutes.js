const express = require("express");
const multer = require("multer");

const { authMiddleware } = require("../middlewares/authMiddleware");
const generationController = require("../controllers/generationController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1
  }
});

const router = express.Router();

router.use(authMiddleware);
router.post("/generate", upload.single("file"), generationController.generate);
router.get("/:documentId", generationController.getDocument);

module.exports = router;
