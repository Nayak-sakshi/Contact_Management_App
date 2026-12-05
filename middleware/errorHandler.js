const { constants } = require("../constants");

const titles = {
  [constants.VALIDATION_ERROR]: "Validation Failed",
  [constants.UNAUTHORIZED]: "Unauthorized",
  [constants.FORBIDDEN]: "Forbidden",
  [constants.NOT_FOUND]: "Not Found",
  [constants.SERVER_ERROR]: "Server error",
};

const errorHandler = (err, req, res, next) => {
  // Errors thrown without a status (e.g. a malformed id) would otherwise leave
  // the status at 200 and the request hanging, so fall back to 500.
  const statusCode = res.statusCode >= 400 ? res.statusCode : constants.SERVER_ERROR;
  res.status(statusCode).json({
    title: titles[statusCode] || "Error",
    message: err.message,
    stackTrace: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

module.exports = errorHandler;
