"use strict";

/**
 * middleware/errorHandler.js
 * ------------------------------------------------------------
 * BÜTÜN xətalar bura gəlir. Hər növ xəta (Mongoose, JWT, JSON parse,
 * öz AppError-larımız) vahid formata çevrilir və server ÇÖKMÜR.
 *
 * Production-da 500 xətalarının daxili detalları (stack, mesaj)
 * istifadəçiyə göstərilmir, yalnız loglanır.
 */

const mongoose = require("mongoose");
const config = require("../config/env");
const logger = require("../config/logger");
const AppError = require("../utils/AppError");

function notFound(req, _res, next) {
  next(
    AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, {
      code: "ROUTE_NOT_FOUND",
    }),
  );
}

const DB_DOWN_ERRORS = new Set([
  "MongoServerSelectionError",
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoNotConnectedError",
  "MongoTopologyClosedError",
]);

function isDatabaseUnavailable(err) {
  if (DB_DOWN_ERRORS.has(err?.name)) return true;
  // DB bağlantısı qopanda Mongoose sorğunu növbədə saxlayır, sonra bu xətanı atır
  return (
    err?.name === "MongooseError" &&
    /buffering timed out|before initial connection/i.test(err.message)
  );
}

function normalizeError(err) {
  if (err instanceof AppError) return err;

  if (err instanceof mongoose.Error.CastError) {
    return AppError.badRequest(`Invalid value for "${err.path}"`, {
      code: "INVALID_ID",
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      location: "body",
      field: e.path,
      message: e.message,
    }));
    return AppError.badRequest("Validation failed", {
      code: "VALIDATION_ERROR",
      details,
    });
  }

  if (err instanceof mongoose.Error.VersionError) {
    return AppError.conflict(
      "Resource was modified by another request. Please retry.",
      {
        code: "VERSION_CONFLICT",
      },
    );
  }

  if (err?.code === 11000) {
    const field =
      Object.keys(err.keyValue ?? err.keyPattern ?? {})[0] ?? "value";
    return AppError.conflict(`${field} already exists`, {
      code: "DUPLICATE_KEY",
    });
  }

  if (isDatabaseUnavailable(err)) {
    return new AppError(
      "Database is temporarily unavailable. Please try again.",
      503,
      {
        code: "DB_UNAVAILABLE",
      },
    );
  }

  // express.json() xətaları
  if (err?.type === "entity.parse.failed") {
    return AppError.badRequest("Malformed JSON in request body", {
      code: "INVALID_JSON",
    });
  }
  if (err?.type === "entity.too.large") {
    return new AppError("Request body is too large", 413);
  }

  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return AppError.unauthorized("Invalid or expired token", {
      code: "INVALID_TOKEN",
    });
  }

  // Digər kitabxanaların 4xx xətaları (http-errors formatı)
  const status = err?.statusCode ?? err?.status;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return new AppError(err.expose ? err.message : "Bad request", status);
  }

  // Gözlənilməyən xəta (bug) — operational deyil
  const unknown = new AppError(
    config.isProduction
      ? "Something went wrong. Please try again later."
      : (err?.message ?? "Unknown error"),
    500,
  );
  unknown.isOperational = false;
  return unknown;
}

// Express error middleware-i məhz 4 parametrli olmalıdır
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const error = normalizeError(err);
  const log = req.log ?? logger;

  if (error.statusCode >= 500) {
    log.error({ err }, "Unhandled error");
  } else {
    log.debug({ code: error.code, message: error.message }, "Request failed");
  }

  // Cavab artıq göndərilməyə başlayıbsa, Express-in default handler-inə ver (bağlantını bağlayır)
  if (res.headersSent) return next(err);

  const body = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error.details && { details: error.details }),
      requestId: req.id,
    },
  };

  if (!config.isProduction && !error.isOperational && err?.stack) {
    body.error.stack = err.stack;
  }

  return res.status(error.statusCode).json(body);
}

module.exports = { notFound, errorHandler };
