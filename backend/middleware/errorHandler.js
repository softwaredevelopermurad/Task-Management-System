/**
 * middleware/errorHandler.js
 * ------------------------------------------------------------
 * BÜTÜN xətalar bura gəlir. Hər növ xəta (Mongoose, JWT, JSON parse,
 * öz AppError-larımız) vahid formata çevrilir və server ÇÖKMÜR.
 *
 * Production-da 500 xətalarının daxili detalları (stack, mesaj)
 * istifadəçiyə göstərilmir, yalnız loglanır.
 *
 * Bu fayldakı iki middleware app.js-də ƏN SONDA qoşulur:
 *   app.use(notFound);      // heç bir route uyğun gəlmədi → 404
 *   app.use(errorHandler);  // hər hansı xəta → JSON cavab
 */

const mongoose = require("mongoose");
const config = require("../config/env");
const logger = require("../config/logger");
const AppError = require("../utils/AppError");

/**
 * Heç bir route uyğun gəlməyəndə işləyir (məs. GET /api/v1/blabla).
 * Xətanı özü cavablamır, errorHandler-ə ötürür — cavab formatı eyni olsun.
 */
function notFound(req, _res, next) {
  next(
    AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, {
      code: "ROUTE_NOT_FOUND",
    }),
  );
}

// MongoDB driver-inin "baza əlçatmazdır" xətalarının adları
const DB_DOWN_ERRORS = new Set([
  "MongoServerSelectionError", // server tapılmadı (serverSelectionTimeoutMS keçdi)
  "MongoNetworkError", // şəbəkə xətası
  "MongoNetworkTimeoutError", // şəbəkə timeout-u
  "MongoNotConnectedError", // bağlantı yoxdur
  "MongoTopologyClosedError", // bağlantı bağlanıb (məs. shutdown zamanı)
]);

/**
 * Xəta "baza müvəqqəti əlçatmazdır" növündəndirmi?
 * Belə xətalar 500 (bug) yox, 503 (sonra yenidən cəhd edin) qaytarmalıdır.
 */
function isDatabaseUnavailable(err) {
  if (DB_DOWN_ERRORS.has(err?.name)) return true;
  // DB bağlantısı qopanda Mongoose sorğunu növbədə saxlayır, sonra bu xətanı atır
  return (
    err?.name === "MongooseError" &&
    /buffering timed out|before initial connection/i.test(err.message)
  );
}

/**
 * İstənilən xətanı AppError-a çevirir (status kodu + code + mesaj).
 * Yoxlamaların sırası vacibdir: ən spesifik hallar əvvəl gəlir.
 *
 * @param {unknown} err
 * @returns {AppError}
 */
function normalizeError(err) {
  // 1) Artıq bizim xətamızdır — olduğu kimi
  if (err instanceof AppError) return err;

  // 2) Səhv formatlı id: məs. ObjectId gözlənilən yerə "abc" gəldi → 400
  if (err instanceof mongoose.Error.CastError) {
    return AppError.badRequest(`Invalid value for "${err.path}"`, {
      code: "INVALID_ID",
    });
  }

  // 3) Mongoose sxem yoxlaması alınmadı (required, maxlength, enum...) → 400
  //    Hər sahənin xətası details massivinə yığılır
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

  // 4) Sənəd oxunandan sonra başqa sorğu onu dəyişib (massivlərdə __v
  //    versiya yoxlaması) → 409, frontend yenidən cəhd etməlidir
  if (err instanceof mongoose.Error.VersionError) {
    return AppError.conflict(
      "Resource was modified by another request. Please retry.",
      {
        code: "VERSION_CONFLICT",
      },
    );
  }

  // 5) Unikal index pozuldu (MongoDB xəta kodu 11000) → 409
  //    Məs. eyni e-poçtla iki qeydiyyat eyni anda gəldi
  if (err?.code === 11000) {
    const field =
      Object.keys(err.keyValue ?? err.keyPattern ?? {})[0] ?? "value";
    return AppError.conflict(`${field} already exists`, {
      code: "DUPLICATE_KEY",
    });
  }

  // 6) Baza əlçatmazdır → 503
  if (isDatabaseUnavailable(err)) {
    return new AppError(
      "Database is temporarily unavailable. Please try again.",
      503,
      {
        code: "DB_UNAVAILABLE",
      },
    );
  }

  // 7) express.json() xətaları
  // Body düzgün JSON deyil (məs. vergül unudulub) → 400
  if (err?.type === "entity.parse.failed") {
    return AppError.badRequest("Malformed JSON in request body", {
      code: "INVALID_JSON",
    });
  }
  // Body limiti (100kb) aşılıb → 413
  if (err?.type === "entity.too.large") {
    return new AppError("Request body is too large", 413);
  }

  // 8) JWT xətaları (adətən protect-də tutulur; bu ehtiyat üçündür) → 401
  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return AppError.unauthorized("Invalid or expired token", {
      code: "INVALID_TOKEN",
    });
  }

  // 9) Digər kitabxanaların 4xx xətaları (http-errors formatı)
  // err.expose = true → mesajı istifadəçiyə göstərmək təhlükəsizdir
  const status = err?.statusCode ?? err?.status;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return new AppError(err.expose ? err.message : "Bad request", status);
  }

  // 10) Gözlənilməyən xəta (bug) — operational deyil → 500
  // Production-da daxili mesaj gizlədilir (məs. "Cannot read properties of
  // undefined" istifadəçiyə kodun quruluşu haqqında məlumat verməsin)
  const unknown = new AppError(
    config.isProduction
      ? "Something went wrong. Please try again later."
      : (err?.message ?? "Unknown error"),
    500,
  );
  unknown.isOperational = false;
  return unknown;
}

/**
 * Mərkəzi xəta handler-i.
 * Express error middleware-i məhz 4 parametrli olmalıdır — Express onu
 * parametr sayına görə adi middleware-dən ayırır (next istifadə olunmasa belə).
 *
 * Cavab formatı:
 *   { success: false, error: { code, message, details?, requestId, stack? } }
 *   requestId — X-Request-Id header-i ilə eyni; istifadəçi xəta bildirəndə
 *               bu id ilə loglarda həmin sorğunu tapmaq olur.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const error = normalizeError(err);
  // req.log — pino-http-in yaratdığı, requestId bağlanmış logger; yoxdursa ümumi logger
  const log = req.log ?? logger;

  if (error.statusCode >= 500) {
    // Server xətası — tam xəta obyekti (stack ilə) loglanır
    log.error({ err }, "Unhandled error");
  } else {
    // İstifadəçi xətası (4xx) — normal haldır, yalnız debug səviyyəsində
    log.debug({ code: error.code, message: error.message }, "Request failed");
  }

  // Cavab artıq göndərilməyə başlayıbsa, Express-in default handler-inə ver (bağlantını bağlayır)
  if (res.headersSent) return next(err);

  const body = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      // details yalnız varsa əlavə olunur (spread + && hiyləsi)
      ...(error.details && { details: error.details }),
      requestId: req.id,
    },
  };

  // Development-də gözlənilməyən xətaların stack-i cavaba əlavə olunur (debug üçün)
  if (!config.isProduction && !error.isOperational && err?.stack) {
    body.error.stack = err.stack;
  }

  return res.status(error.statusCode).json(body);
}

module.exports = { notFound, errorHandler };
