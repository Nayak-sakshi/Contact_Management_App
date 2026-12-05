const asyncHandler = require("express-async-handler");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const validateToken = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.Authorization || req.headers.authorization;
  const token = authHeader && authHeader.startsWith("Bearer") ? authHeader.split(" ")[1] : null;

  if (!token) {
    res.status(401);
    throw new Error("User is not authorized or token is missing");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("User is not authorized");
  }
  const user = decoded.user?.id && await User.findById(decoded.user.id).select("sessionVersion").lean();
  if (!user || (user.sessionVersion ?? 0) !== (decoded.sessionVersion ?? 0)) {
    res.status(401);
    throw new Error("User is not authorized");
  }
  req.user = decoded.user;
  next();
});

module.exports = validateToken;
