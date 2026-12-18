/**
 * config/env.js
 * ------------------------------------------------------------
 * Tətbiqin BÜTÜN konfiqurasiyası buradan gəlir.
 *
 * Bu fayl üç iş görür:
 *  1. config/config.env faylını oxuyur (dotenv) → dəyərlər process.env-ə yazılır
 *  2. process.env-i Joi sxemi ilə yoxlayır (validation): tip, aralıq,
 *     icazə verilən dəyərlər, mütləq olanlar
 *  3. Yoxlamadan keçmiş dəyərləri rahat, qruplaşdırılmış obyektə yığır
 *     (config.jwt.accessSecret, config.cors.origins ...) və dondurur (immutable)
 *
 * Səhv və ya çatışmayan dəyişən varsa, server heç başlamır ("fail fast"):
 * problem production-da saatlar sonra yox, elə ilk saniyədə görünür.
 *
 * İstifadə:
 *   const config = require("../config/env");
 *   config.port, config.isProduction, config.mongo.uri ...
 */

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv"); // .env formatlı faylı oxuyub process.env-ə yazır
const Joi = require("joi"); // sxem əsaslı yoxlama (validation) kitabxanası

// Bütün mühit dəyişənləri bu faylla eyni qovluqdakı config.env-dədir.
// __dirname = bu faylın yerləşdiyi qovluq (config/)
const ENV_FILE = path.join(__dirname, "config.env");
const envFileFound = fs.existsSync(ENV_FILE);

// Production-da (Docker, Render, Railway...) dəyişənlər adətən platformadan gəlir və
// fayl olmaya bilər. dotenv artıq mövcud olan process.env dəyərlərinin üstünə yazmır.
// quiet: true — dotenv-in konsola yazdığı məlumat mesajını söndürür.
if (envFileFound) {
  dotenv.config({ path: ENV_FILE, quiet: true });
}

/**
 * Hər mühit dəyişəninin qaydası:
 *  - .default(x)  → dəyişən verilməyibsə x istifadə olunur
 *  - .required()  → mütləq olmalıdır, yoxdursa server başlamır
 *  - Joi.number() → "5000" (mətn) avtomatik 5000 (rəqəm) olur
 */
const envSchema = Joi.object({
  // İş rejimi: yalnız bu 3 dəyər qəbul edilir
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),
  // .port() → 0–65535 aralığında tam ədəd
  PORT: Joi.number().port().default(5000),

  // Lokal MongoDB üçün "localhost" yox, 127.0.0.1 yazın: Node 17+ bəzən ::1 (IPv6)
  // seçir və MongoDB yalnız IPv4-də dinləyirsə ECONNREFUSED alırsınız.
  // Atlas üçün: mongodb+srv://...
  // .pattern() — mətn mongodb:// və ya mongodb+srv:// ilə başlamalıdır
  MONGO_URI: Joi.string()
    .pattern(/^mongodb(\+srv)?:\/\//)
    .required()
    .messages({
      // Joi-nin standart mesajı əvəzinə aydın izah
      "string.pattern.base":
        "MONGO_URI must start with mongodb:// or mongodb+srv://",
    }),

  // JWT imza açarı: qısa açarı brute-force ilə tapmaq olar, ona görə min. 32 simvol
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  // "15m", "1h", "7d" formatı (jsonwebtoken kitabxanası bunu başa düşür)
  JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
  // Refresh token ömrü (gün): 1–90
  REFRESH_TOKEN_EXPIRES_DAYS: Joi.number().integer().min(1).max(90).default(7),
  // bcrypt cost: 10-dan az — zəif, 14-dən çox — login çox yavaş olar
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(10).max(14).default(12),

  // Vergüllə ayrılmış ünvanlar; aşağıda massivə çevrilir
  CORS_ORIGINS: Joi.string().default("http://localhost:5173"),
  COOKIE_SAME_SITE: Joi.string().valid("strict", "lax", "none").default("lax"),
  // Neçə proxy-yə etibar edilsin (0 = heç birinə, 1 = bir Nginx və s.)
  TRUST_PROXY: Joi.number().integer().min(0).default(0),

  // Pino-nun qəbul etdiyi log səviyyələri
  LOG_LEVEL: Joi.string()
    .valid("fatal", "error", "warn", "info", "debug", "trace", "silent")
    .default("info"),

  // Rate limit parametrləri (middleware/rateLimiter.js istifadə edir)
  RATE_LIMIT_WINDOW_MINUTES: Joi.number().integer().min(1).default(15),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).default(300),
  AUTH_RATE_LIMIT_MAX: Joi.number().integer().min(1).default(10),
  // unknown(true): process.env-də PATH, HOME kimi sistemin başqa dəyişənləri
  // də var — onlara görə xəta verilməsin
}).unknown(true);

// Yoxlama:
//   value (env) — tipləri çevrilmiş və default-larla tamamlanmış dəyərlər
//   error       — xəta varsa, bütün detalları ilə
// abortEarly: false  → ilk xətada dayanma, BÜTÜN xətaları bir dəfəyə göstər
// wrap.label: false  → mesajlarda dəyişən adı dırnaqsız olsun: PORT ("PORT" yox)
const { value: env, error } = envSchema.validate(process.env, {
  abortEarly: false,
  errors: { wrap: { label: false } },
});

// Xəta varsa: hamısını siyahı şəklində göstərib serveri başlamadan dayandır.
// Nümunə çıxış:
//   Invalid environment configuration:
//     - MONGO_URI is required
//     - JWT_ACCESS_SECRET length must be at least 32 characters long
//   Check /.../config/config.env
if (error) {
  const details = error.details.map((d) => `  - ${d.message}`).join("\n");
  const hint = envFileFound
    ? `Check ${ENV_FILE}`
    : `Env file not found: ${ENV_FILE}`;
  throw new Error(`Invalid environment configuration:\n${details}\n${hint}`);
}

const isProduction = env.NODE_ENV === "production";
const sameSite = env.COOKIE_SAME_SITE;

/**
 * Tətbiqin qalan hissəsinin istifadə etdiyi konfiqurasiya obyekti.
 * Düz dəyişən adları (JWT_ACCESS_SECRET) əvəzinə məntiqi qruplar:
 * config.jwt.accessSecret, config.cors.origins və s.
 */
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
    // issuer (kim verib) və audience (kimin üçündür) token-in içinə yazılır
    // və yoxlanılır: başqa sistemin token-i (təsadüfən eyni açarla imzalansa belə)
    // bu API-də qəbul edilmir
    issuer: "task-management-api",
    audience: "task-management-client",
  },

  refreshToken: {
    cookieName: "refreshToken", // brauzerdəki cookie-nin adı
    expiresDays: env.REFRESH_TOKEN_EXPIRES_DAYS,
    maxActiveSessions: 10, // bir istifadəçinin eyni anda maks. aktiv sessiya (cihaz) sayı
  },

  bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,

  cors: {
    // "a, b,,c" → ["a", "b", "c"] (boşluqlar təmizlənir, boş elementlər atılır)
    origins: env.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  },

  cookie: {
    sameSite,
    // secure: cookie yalnız HTTPS üzərindən göndərilsin.
    // sameSite=none brauzerlərdə yalnız secure cookie ilə işləyir
    secure: isProduction || sameSite === "none",
  },

  trustProxy: env.TRUST_PROXY,

  log: {
    level: env.LOG_LEVEL,
  },

  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000, // dəqiqə → millisaniyə
    max: env.RATE_LIMIT_MAX,
    authMax: env.AUTH_RATE_LIMIT_MAX,
  },
};

// Object.freeze — config təsadüfən dəyişdirilməsin (config.port = 1 işləməz).
// Qeyd: freeze yalnız ÜST səviyyəni dondurur; config.jwt kimi iç obyektlər
// texniki olaraq dəyişdirilə bilər — sadəcə kodda bunu etməyin.
module.exports = Object.freeze(config);
