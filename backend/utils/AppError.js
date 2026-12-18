"use strict";

/**
 * utils/AppError.js
 * ------------------------------------------------------------
 * "Gözlənilən" (operational) xətalar üçün vahid sinif.
 *
 * Gözlənilən xəta — proqramın səhvi (bug) DEYİL, normal vəziyyətdir:
 * "tapşırıq tapılmadı", "icazən yoxdur", "e-poçt artıq var" və s.
 *
 * Controller-də `throw AppError.notFound('Task not found')` yazırsınız,
 * qalanını errorHandler middleware-i edir: düzgün HTTP status kodu və
 * vahid formatda JSON cavab qaytarır.
 *
 * Nümunələr:
 *   throw AppError.badRequest("Invalid date");
 *   throw AppError.conflict("Email is already registered", { code: "EMAIL_TAKEN" });
 *   throw new AppError("Too many requests", 429, { code: "RATE_LIMITED" });
 */

// Status koduna görə default xəta kodu (frontend "code" sahəsinə baxıb
// nə etməli olduğunu bilir — mesaj mətninə yox)
const DEFAULT_CODES = {
  400: "BAD_REQUEST", // sorğu səhvdir
  401: "UNAUTHORIZED", // giriş tələb olunur / token səhvdir
  403: "FORBIDDEN", // giriş var, amma icazə yoxdur
  404: "NOT_FOUND", // tapılmadı
  409: "CONFLICT", // ziddiyyət (məs. dublikat)
  413: "PAYLOAD_TOO_LARGE", // body çox böyükdür
  429: "TOO_MANY_REQUESTS", // rate limit
  500: "INTERNAL_ERROR", // serverin daxili xətası
  503: "SERVICE_UNAVAILABLE", // servis (məs. DB) müvəqqəti əlçatmazdır
};

class AppError extends Error {
  /**
   * @param {string} message — istifadəçiyə göstəriləcək mesaj
   * @param {number} statusCode — HTTP status kodu (default 500)
   * @param {{ code?: string, details?: unknown }} [options]
   *   code    — maşın üçün xəta kodu ("EMAIL_TAKEN"); verilməsə DEFAULT_CODES-dan
   *   details — əlavə məlumat (məs. validation xətalarının siyahısı)
   */
  constructor(message, statusCode = 500, { code, details } = {}) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code ?? DEFAULT_CODES[statusCode] ?? "ERROR";
    this.details = details;
    // true → gözlənilən xətadır; errorHandler stack-i cavaba əlavə etmir
    this.isOperational = true;
    // Stack trace-dən bu konstruktorun özünü çıxarır — xəta harada atılıbsa
    // stack oradan başlasın (?. — bu funksiya olmayan mühitlərdə çökməsin)
    Error.captureStackTrace?.(this, this.constructor);
  }

  // ---- Qısa yollar (factory metodları) — tez-tez işlənən statuslar üçün ----

  /** 400 — sorğu səhvdir (məntiqi yoxlama alınmadı) */
  static badRequest(message = "Bad request", options) {
    return new AppError(message, 400, options);
  }

  /** 401 — autentifikasiya yoxdur və ya token etibarsızdır */
  static unauthorized(message = "Authentication required", options) {
    return new AppError(message, 401, options);
  }

  /** 403 — istifadəçi tanınır, amma bu əməliyyata icazəsi yoxdur */
  static forbidden(
    message = "You do not have permission to perform this action",
    options,
  ) {
    return new AppError(message, 403, options);
  }

  /** 404 — resurs tapılmadı (və ya istifadəçi onu görə bilməz) */
  static notFound(message = "Resource not found", options) {
    return new AppError(message, 404, options);
  }

  /** 409 — ziddiyyət: dublikat, artıq mövcuddur və s. */
  static conflict(message = "Conflict", options) {
    return new AppError(message, 409, options);
  }
}

module.exports = AppError;
