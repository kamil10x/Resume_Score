const express = require("express");
const router = express.Router();
const ResumeController = require("../Controllers/resume");
const { upload } = require("../utils/multer");
const { verifyToken, loadUser, requireAdmin } = require("../middleware/auth");
const { analyzeLimiter } = require("../middleware/rateLimits");

// Every resume route needs a valid Google session and an existing user.
router.use(verifyToken, loadUser);

router.post("/addResume", analyzeLimiter, upload.single("resume"), ResumeController.addResume);
router.get("/get", ResumeController.getAllResumesForUser);
router.get("/get/admin", requireAdmin, ResumeController.getResumeForAdmin);

module.exports = router;
