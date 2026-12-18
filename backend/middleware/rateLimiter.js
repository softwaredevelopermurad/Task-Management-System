/**
 * middleware/rateLimiter.js
 * ------------------------------------------------------------
 * Sorğu limiti — bir IP-dən gələn həddən artıq sorğular serveri
 * yükləyib "dondurmasın", login brute-force mümkün olmasın.
 *
 * İki limiter:
 *  apiLimiter  — bütün /api/v1 üçün ümumi limit (default: 15 dəq-də 300 sorğu)
 *  authLimiter — login, register, şifrə dəyişmə üçün sərt limit
 *                (default: 15 dəq-də 10 UĞURSUZ cəhd)
 *
 * Limit aşılanda: 429 Too Many Requests, code: "RATE_LIMITED".
 *
 * Qeyd: Default MemoryStore yalnız TƏK server instansiyası üçündür.
 * Bir neçə instansiya (PM2 cluster, Kubernetes) olarsa → rate-limit-redis.
 * (Hər instansiyanın öz yaddaşı olsa, limit faktiki olaraq N dəfə böyüyər.)
 */

const { rateLimit } = require("express-rate-limit");
const config = require("../config/env");
const AppError = require("../utils/AppError");

/**
 * Limit aşılanda nə edilsin: kitabxananın öz cavabı əvəzinə xətanı
 * errorHandler-ə ötürürük — cavab bütün digər xətalarla eyni formatda olsun.
 */
function limitHandler(_req, _res, next) {
  next(
    new AppError("Too many requests. Please try again later.", 429, {
      code: "RATE_LIMITED",
    }),
  );
}

// Hər iki limiter üçün ortaq parametrlər
const common = {
  // Cavaba standart RateLimit / RateLimit-Policy header-ləri əlavə olunur
  // (IETF draft-8): frontend nə qədər sorğu qaldığını görə bilər
  standardHeaders: "draft-8",
  legacyHeaders: false, // köhnə X-RateLimit-* header-ləri göndərilmir
  handler: limitHandler,
  skip: () => config.isTest, // testlərdə limit işləmir
};

/** Bütün API üçün ümumi limit */
const apiLimiter = rateLimit({
  ...common,
  windowMs: config.rateLimit.windowMs, // pəncərə müddəti
  limit: config.rateLimit.max, // pəncərədə maksimum sorğu
});

/**
 * Login / register üçün sərt limit — yalnız UĞURSUZ cəhdlər sayılır.
 * skipSuccessfulRequests: uğurlu cavab (status < 400) sayğacı geri azaldır,
 * yəni normal istifadəçi limitə düşmür, şifrə təxmin edən isə tez bloklanır.
 *
 * Diqqət: bu bir limiter instansiyası bir neçə route-da (register, login,
 * /users/me/password) işlədilir — sayğac onlar arasında ORTAQDIR (bir IP üçün).
 */
const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000, // 15 dəqiqə
  limit: config.rateLimit.authMax,
  skipSuccessfulRequests: true,
  identifier: "auth", // RateLimit-Policy header-ində bu limitin adı
});

module.exports = { apiLimiter, authLimiter };
