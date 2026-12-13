const express = require("express");
const router = express.Router();
const UserController = require("../Controllers/user");
const { verifyToken, loadUser } = require("../middleware/auth");

router.post("/", verifyToken, UserController.login);
router.get("/me", verifyToken, loadUser, UserController.me);

module.exports = router;
