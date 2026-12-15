"use strict";

/**
 * config/logger.js
 * ------------------------------------------------------------
 * Pino — Node.js üçün ən sürətli logger-lərdən biri.
 * console.log istifadə etmirik: o, strukturlu deyil və yüksək yükdə
 * event loop-u yavaşlada bilər.
 *
 * Development: rəngli, oxunaqlı çıxış (pino-pretty).
 * Production : JSON çıxış (log toplayıcılar üçün: ELK, Loki, Datadog...).
 */

const pino = require("pino");
const config = require("./env");

function prettyTransport() {
  if (!config.isDevelopment) return undefined;
  try {
    require.resolve("pino-pretty");
  } catch {
    return undefined; // devDependencies quraşdırılmayıbsa JSON-a qayıdırıq, çökmürük
  }
  return {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:HH:MM:ss",
      ignore: "pid,hostname,service,env",
    },
  };
}

const logger = pino({
  level: config.isTest ? "silent" : config.log.level,
  base: { service: "task-api", env: config.env },
  timestamp: pino.stdTimeFunctions.isoTime,
  // Həssas məlumatlar heç vaxt loglara düşməsin
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "password",
      "*.password",
      "*.currentPassword",
      "*.newPassword",
      "*.refreshToken",
      "*.accessToken",
    ],
    censor: "[REDACTED]",
  },
  transport: prettyTransport(),
});

module.exports = logger;
