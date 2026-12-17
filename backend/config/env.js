/**
 * config/env.js
 * ------------------------------------------------------------
 * config/config.env faylını oxuyur, BÜTÜN dəyişənləri yoxlayır (validation)
 * və tətbiqin qalan hissəsinə dondurulmuş (immutable) config verir.
 *
 * Səhv və ya çatışmayan dəyişən varsa, server heç başlamır
 * ("fail fast") — production-da gizli xətalar olmasın deyə.
 */

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");
const Joi = require("joi");

// Bütün mühit dəyişənləri bu faylla eyni qovluqdakı config.env-dədir
const ENV_FILE = path.join(__dirname, "config.env");
const envFileFound = fs.existsSync(ENV_FILE);

// Production-da (Docker, Render, Railway...) dəyişənlər adətən platformadan gəlir və
// fayl olmaya bilər. dotenv artıq mövcud olan process.env dəyərlərinin üstünə yazmır.
if (envFileFound) {
  dotenv.config({ path: ENV_FILE, quiet: true });
}

const envSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),
  PORT: Joi.number().port().default(5000),

  // Lokal MongoDB üçün "localhost" yox, 127.0.0.1 yazın: Node 17+ bəzən ::1 (IPv6)
  // seçir və MongoDB yalnız IPv4-də dinləyirsə ECONNREFUSED alırsınız.
  // Atlas üçün: mongodb+srv://...
  MONGO_URI: Joi.string()
    .pattern(/^mongodb(\+srv)?:\/\//)
    .required()
    .messages({
      "string.pattern.base":
        "MONGO_URI must start with mongodb:// or mongodb+srv://",
    }),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_DAYS: Joi.number().integer().min(1).max(90).default(7),
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(10).max(14).default(12),

  CORS_ORIGINS: Joi.string().default("http://localhost:5173"),
  COOKIE_SAME_SITE: Joi.string().valid("strict", "lax", "none").default("lax"),
  TRUST_PROXY: Joi.number().integer().min(0).default(0),

  LOG_LEVEL: Joi.string()
    .valid("fatal", "error", "warn", "info", "debug", "trace", "silent")
    .default("info"),

  RATE_LIMIT_WINDOW_MINUTES: Joi.number().integer().min(1).default(15),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).default(300),
  AUTH_RATE_LIMIT_MAX: Joi.number().integer().min(1).default(10),
}).unknown(true);

const { value: env, error } = envSchema.validate(process.env, {
  abortEarly: false,
  errors: { wrap: { label: false } },
});

if (error) {
  const details = error.details.map((d) => `  - ${d.message}`).join("\n");
  const hint = envFileFound
    ? `Check ${ENV_FILE}`
    : `Env file not found: ${ENV_FILE}`;
  throw new Error(`Invalid environment configuration:\n${details}\n${hint}`);
}

const isProduction = env.NODE_ENV === "production";
const sameSite = env.COOKIE_SAME_SITE;

const config = {
  env: env.NODE_ENV,
  isProduction,
  isDevelopment: env.NODE_ENV === "development",
  isTest: env.NODE_ENV === "test",
  port: env.PORT,

  mongo: {
    uri: env.MONGO_URI,
  },

  jwt: {
    accessSecret: env.JWT_ACCESS_SECRET,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: "task-management-api",
    audience: "task-management-client",
  },

  refreshToken: {
    cookieName: "refreshToken",
    expiresDays: env.REFRESH_TOKEN_EXPIRES_DAYS,
    maxActiveSessions: 10,
  },

  bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,

  cors: {
    origins: env.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  },

  cookie: {
    sameSite,
    // sameSite=none brauzerlərdə yalnız secure cookie ilə işləyir
    secure: isProduction || sameSite === "none",
  },

  trustProxy: env.TRUST_PROXY,

  log: {
    level: env.LOG_LEVEL,
  },

  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: env.RATE_LIMIT_MAX,
    authMax: env.AUTH_RATE_LIMIT_MAX,
  },
};

module.exports = Object.freeze(config);