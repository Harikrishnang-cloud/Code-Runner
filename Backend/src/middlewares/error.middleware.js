const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError } = require("../utils/error-handler");
const logger = require("../utils/logger");
const { sendError } = require("../utils/response");

function notFoundHandler(req, res, next) {
  next(
    new AppError(`Route not found: ${req.method} ${req.originalUrl}`, {
      statusCode: 404,
      errorCategory: ERROR_CATEGORIES.NOT_FOUND
    })
  );
}

function errorHandler(err, req, res, _next) {
  if (err && err.type === "entity.too.large") {
    return sendError(res, {
      message: "Request payload exceeds the maximum allowed size.",
      statusCode: 413,
      errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR,
      requestId: req.requestId
    });
  }

  if (err && err.type === "entity.parse.failed") {
    return sendError(res, {
      message: "Invalid JSON request body.",
      statusCode: 400,
      errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR,
      requestId: req.requestId
    });
  }

  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : err.statusCode || 500;
  const errorCategory = isAppError ? err.errorCategory : err.errorCategory || ERROR_CATEGORIES.INTERNAL_ERROR;
  const isOperational = isAppError ? err.isOperational : statusCode < 500;

  logger.error("Request error", {
    requestId: req.requestId,
    endpoint: req.originalUrl,
    statusCode,
    errorCategory,
    error: err
  });

  const clientMessage = isOperational ? err.message : "Internal server error";

  return sendError(res, {
    message: clientMessage,
    statusCode,
    errorCategory,
    requestId: req.requestId,
    line: isAppError ? err.line : null
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
