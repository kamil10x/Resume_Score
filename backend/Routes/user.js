const express = require("express");
const router = express.Router();
const UserController = require("../Controllers/user");
const { verifyToken, loadUser } = require("../middleware/auth");
const { loginLimiter } = require("../middleware/rateLimits");

router.post("/", loginLimiter, verifyToken, UserController.login);
router.get("/me", verifyToken, loadUser, UserController.me);

module.exports = router;
