const express = require("express");
const router = express.Router();
const ResumeController = require("../Controllers/resume");
const { upload } = require("../utils/multer");
const { verifyToken, loadUser, requireAdmin } = require("../middleware/auth");

router.use(verifyToken, loadUser);

router.post("/addResume", upload.single("resume"), ResumeController.addResume);
router.get("/get", ResumeController.getAllResumesForUser);
router.get("/get/admin", requireAdmin, ResumeController.getResumeForAdmin);

module.exports = router;
