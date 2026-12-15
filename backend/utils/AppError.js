"use strict";

/**
 * utils/AppError.js
 * ------------------------------------------------------------
 * "Gözlənilən" (operational) xətalar üçün vahid sinif.
 * Controller-də `throw AppError.notFound('Task not found')` yazırsınız,
 * qalanını errorHandler middleware-i edir.
 */

const DEFAULT_CODES = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  429: "TOO_MANY_REQUESTS",
  500: "INTERNAL_ERROR",
  503: "SERVICE_UNAVAILABLE",
};

class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   * @param {{ code?: string, details?: unknown }} [options]
   */
  constructor(message, statusCode = 500, { code, details } = {}) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code ?? DEFAULT_CODES[statusCode] ?? "ERROR";
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = "Bad request", options) {
    return new AppError(message, 400, options);
  }

  static unauthorized(message = "Authentication required", options) {
    return new AppError(message, 401, options);
  }

  static forbidden(
    message = "You do not have permission to perform this action",
    options,
  ) {
    return new AppError(message, 403, options);
  }

  static notFound(message = "Resource not found", options) {
    return new AppError(message, 404, options);
  }

  static conflict(message = "Conflict", options) {
    return new AppError(message, 409, options);
  }
}

module.exports = AppError;
