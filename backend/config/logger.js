/**
 * config/logger.js
 * ------------------------------------------------------------
 * Tətbiqin ümumi logger-i — Pino (Node.js üçün ən sürətli logger-lərdən biri).
 *
 * Niyə console.log yox?
 *  - console.log strukturlu deyil — loglarda axtarmaq/filtr etmək çətindir
 *  - yüksək yükdə event loop-u yavaşlada bilər
 *  - səviyyələr (info/warn/error) və həssas sahələrin gizlədilməsi yoxdur
 *
 * Çıxış formatı:
 *  - Development: rəngli, oxunaqlı (pino-pretty)
 *  - Production : hər sətir bir JSON (log toplayıcılar üçün: ELK, Loki, Datadog...)
 *
 * İstifadə:
 *   logger.info("Server started");
 *   logger.error({ err }, "Something failed");   // əvvəl obyekt, sonra mesaj
 */

const pino = require("pino");
const config = require("./env");

/**
 * Development rejimində pino-pretty "transport"-unu qaytarır.
 * Transport — logları ayrıca worker thread-də formatlayan moduldur
 * (əsas thread yüklənmir).
 *
 * undefined qaytarırsa, Pino standart JSON çıxışı verir. Bu iki halda olur:
 *  - rejim development deyil (production / test)
 *  - pino-pretty quraşdırılmayıb (devDependency olduğu üçün production-da adətən yoxdur)
 */
function prettyTransport() {
  if (!config.isDevelopment) return undefined;
  try {
    // require.resolve paketi yükləmir, sadəcə mövcud olub-olmadığını yoxlayır
    require.resolve("pino-pretty");
  } catch {
    return undefined; // devDependencies quraşdırılmayıbsa JSON-a qayıdırıq, çökmürük
  }
  return {
    target: "pino-pretty",
    options: {
      colorize: true, // səviyyələr rəngli (INFO yaşıl, ERROR qırmızı...)
      translateTime: "SYS:HH:MM:ss", // vaxt kompüterin saat qurşağında, qısa formatda
      // Sorğu loqu mesajın özündədir ("GET /api/v1/tasks 200 12ms"),
      // req/res obyektləri terminalı doldurmasın. Production JSON-da hamısı qalır.
      ignore: "pid,hostname,service,env,req,res,responseTime",
    },
  };
}

const logger = pino({
  // Testlərdə loglar tam söndürülür (test çıxışı təmiz qalsın)
  level: config.isTest ? "silent" : config.log.level,
  // Hər log sətrinə avtomatik əlavə olunan sahələr — bir neçə servisin
  // logları bir yerə yığılanda hansı servisə aid olduğu bilinsin
  base: { service: "task-api", env: config.env },
  // Vaxt ISO formatında: "2026-12-17T13:27:00.000Z"
  timestamp: pino.stdTimeFunctions.isoTime,
  // Həssas məlumatlar heç vaxt loglara düşməsin — bu yollardakı dəyərlər
  // "[REDACTED]" sözü ilə əvəz olunur:
  //   "password"   → log obyektinin üst səviyyəsindəki password
  //   "*.password" → bir səviyyə içəridəki password (məs. { body: { password } })
  redact: {
    paths: [
      "req.headers.authorization", // "Bearer <token>"
      "req.headers.cookie", // refresh token cookie-si
      'res.headers["set-cookie"]', // cavabda göndərilən yeni cookie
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
