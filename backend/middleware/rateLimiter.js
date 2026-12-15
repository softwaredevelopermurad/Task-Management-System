"use strict";

/**
 * middleware/rateLimiter.js
 * ------------------------------------------------------------
 * Sorğu limiti — bir IP-dən gələn həddən artıq sorğular serveri
 * yükləyib "dondurmasın", login brute-force mümkün olmasın.
 *
 * Qeyd: Default MemoryStore yalnız TƏK server instansiyası üçündür.
 * Bir neçə instansiya (PM2 cluster, Kubernetes) olarsa → rate-limit-redis.
 */

const { rateLimit } = require("express-rate-limit");
const config = require("../config/env");
const AppError = require("../utils/AppError");

function limitHandler(_req, _res, next) {
  next(
    new AppError("Too many requests. Please try again later.", 429, {
      code: "RATE_LIMITED",
    }),
  );
}

const common = {
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: limitHandler,
  skip: () => config.isTest,
};

/** Bütün API üçün ümumi limit */
const apiLimiter = rateLimit({
  ...common,
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
});

/** Login / register üçün sərt limit — yalnız UĞURSUZ cəhdlər sayılır */
const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: config.rateLimit.authMax,
  skipSuccessfulRequests: true,
  identifier: "auth",
});

module.exports = { apiLimiter, authLimiter };
