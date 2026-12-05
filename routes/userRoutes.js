const express = require("express");
const { rateLimit } = require("express-rate-limit");
const {
  registerUser,
  loginUser,
  currentUser,
} = require("../controllers/userController");
const validateToken = require("../middleware/validateTokenHandler");
const { forgotPassword, resetPassword } = require("../controllers/passwordResetController");

const router = express.Router();
const resetLimits = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
};

router.post("/register", registerUser);

router.post("/login", loginUser);
router.post("/forgot-password", rateLimit({ ...resetLimits, limit: 10 }), forgotPassword);
router.post("/reset-password", rateLimit({ ...resetLimits, limit: 30 }), resetPassword);

router.get("/current",validateToken, currentUser);

module.exports = router;
