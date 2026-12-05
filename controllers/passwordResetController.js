const { createHash, randomBytes } = require("node:crypto");
const bcrypt = require("bcrypt");
const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const sendPasswordReset = require("../config/passwordResetMailer");

const RESET_WINDOW_MS = 30 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;
const INVALID_LINK = "This reset link is invalid or has expired. Request a new one.";
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const forgotPassword = asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (email.length > 254 || !/^[^\s@<>(),;:"\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (!sendPasswordReset) {
    return res.status(503).json({ message: "Password reset is temporarily unavailable." });
  }

  // Return the same response before looking up the account or contacting SMTP.
  res.status(202).json({ message: "If an account exists for that email, we’ll send a password reset link." });
  try {
    const now = Date.now();
    const token = randomBytes(32).toString("hex");
    const passwordResetTokenHash = hashToken(token);
    const user = await User.findOneAndUpdate(
      {
        email,
        $or: [
          { passwordResetRequestedAt: { $exists: false } },
          { passwordResetRequestedAt: { $lte: new Date(now - REQUEST_COOLDOWN_MS) } },
        ],
      },
      {
        $set: {
          passwordResetTokenHash,
          passwordResetExpiresAt: new Date(now + RESET_WINDOW_MS),
          passwordResetRequestedAt: new Date(now),
        },
      },
      { projection: { email: 1 } }
    );
    if (!user) return;

    try {
      await sendPasswordReset(user.email, token);
    } catch (err) {
      await User.updateOne(
        { _id: user._id, passwordResetTokenHash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 } }
      );
      throw err;
    }
  } catch {
    console.error("Could not issue a password reset link.");
  }
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body ?? {};
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ message: INVALID_LINK });
  }
  if (typeof password !== "string" || password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ message: "Use a password of at least 6 characters and at most 72 bytes." });
  }

  const passwordResetTokenHash = hashToken(token);
  const user = await User.exists({ passwordResetTokenHash, passwordResetExpiresAt: { $gt: new Date() } });
  if (!user) return res.status(400).json({ message: INVALID_LINK });

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await User.updateOne(
    { _id: user._id, passwordResetTokenHash, passwordResetExpiresAt: { $gt: new Date() } },
    {
      $set: { password: passwordHash },
      $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 },
      $inc: { sessionVersion: 1 },
    }
  );
  if (!result.modifiedCount) return res.status(400).json({ message: INVALID_LINK });
  return res.status(200).json({ message: "Password reset. Sign in with your new password." });
});

module.exports = { forgotPassword, resetPassword };
