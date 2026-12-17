"use strict";

/**
 * app.js — GİRİŞ NÖQTƏSİ
 * ------------------------------------------------------------
 * 1. Config (config/config.env) və logger yüklənir — config səhvdirsə dərhal dayanır
 * 2. Express tətbiqi qurulur: təhlükəsizlik header-ləri, CORS, body/cookie parser,
 *    sanitize, rate limit, route-lar, 404 və vahid xəta handler-i
 * 3. MongoDB-yə qoşulur (retry ilə), sonra HTTP server timeout-larla başlayır
 * 4. SIGINT/SIGTERM gələndə "graceful shutdown": yeni sorğu qəbul edilmir,
 *    başlanmış sorğular bitirilir, DB bağlantısı səliqəli bağlanır
 *
 * Başlatmaq: npm run dev  (node --watch app.js)
 * Testlərdə: require("./app") yalnız Express tətbiqini qaytarır, server başlamır.
 */

const http = require("node:http");
const crypto = require("node:crypto");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const pinoHttp = require("pino-http");

const config = require("./config/env");
const logger = require("./config/logger");
const { connectDB, disconnectDB } = require("./config/database");
const sanitize = require("./middleware/sanitize");
const { apiLimiter } = require("./middleware/rateLimiter");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const healthRoutes = require("./routers/health");
const apiRoutes = require("./routers");

// ============================================================
//  Express tətbiqi
// ============================================================

const app = express();

// Nginx / load balancer arxasında req.ip düzgün olsun (rate limit IP-yə görə sayır)
app.set("trust proxy", config.trustProxy);

// Hər sorğuya id (X-Request-Id) və req.log — errorHandler bunları istifadə edir
app.use(
  pinoHttp({
    logger,
    genReqId(req, res) {
      const incoming = req.headers["x-request-id"];
      const id =
        typeof incoming === "string" && /^[\w-]{1,100}$/.test(incoming)
          ? incoming
          : crypto.randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    customLogLevel(_req, res, err) {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    // Qısa loq: "GET /api/v1/tasks 200 12ms" — bütün header-lər loqa düşmür
    customSuccessMessage: (req, res, ms) =>
      `${req.method} ${req.originalUrl ?? req.url} ${res.statusCode} ${Math.round(ms)}ms`,
    customErrorMessage: (req, res, err) =>
      `${req.method} ${req.originalUrl ?? req.url} ${res.statusCode} — ${err.message}`,
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
    // Health check-lər hər bir neçə saniyədən bir gəlir — loqları doldurmasın
    autoLogging: { ignore: (req) => req.url.startsWith("/health") },
  }),
);

app.use(helmet());
app.use(
  cors({
    origin: config.cors.origins,
    credentials: true, // refresh token cookie-si brauzerdən göndərilsin
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(sanitize);

app.use("/health", healthRoutes);
app.use("/api/v1", apiLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

// ============================================================
//  HTTP server və graceful shutdown
// ============================================================

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server;
let isShuttingDown = false;

async function shutdown(reason, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ reason }, "Graceful shutdown started");

  // Nə isə ilişib qalsa, 10 saniyədən sonra məcburi çıxış
  const forceExit = setTimeout(() => {
    logger.error("Graceful shutdown timed out — forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  let code = exitCode;
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
        server.closeIdleConnections(); // keep-alive bağlantıları gözləməsin
      });
      logger.info("HTTP server closed");
    }
    await disconnectDB();
  } catch (err) {
    logger.error({ err }, "Error during shutdown");
    code = 1;
  } finally {
    clearTimeout(forceExit);
    logger.info("Shutdown complete");
    process.exit(code);
  }
}

async function start() {
  await connectDB();

  server = http.createServer(app);

  // Timeout-lar: yavaş/ilişmiş client-lər serveri "dondura" bilməsin (Slowloris qarşısı)
  server.requestTimeout = 30_000; // bütün sorğu maks. 30 san
  server.headersTimeout = 20_000; // header-lər 20 san ərzində gəlməlidir
  server.keepAliveTimeout = 65_000; // load balancer-in (60 san) timeout-undan böyük olmalıdır

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.fatal(
        `Port ${config.port} is already in use. Stop the other process or change PORT in config/config.env`,
      );
    } else {
      logger.fatal({ err }, "HTTP server error");
    }
    shutdown("serverError", 1);
  });

  server.listen(config.port, () => {
    logger.info(
      `Server running on http://localhost:${config.port} (${config.env})`,
    );
    logger.info(`API base URL: http://localhost:${config.port}/api/v1`);
  });
}

// Server yalnız "node app.js" ilə işə salınanda başlayır.
// Testlər require("./app") edəndə yalnız Express tətbiqi qaytarılır.
if (require.main === module) {
  // Tutulmamış xəta → proses vəziyyəti etibarsızdır. Loglayıb səliqəli çıxırıq;
  // PM2 / Docker / systemd prosesi avtomatik yenidən başladır.
  process.on("uncaughtException", (err) => {
    logger.fatal({ err }, "Uncaught exception");
    shutdown("uncaughtException", 1);
  });

  process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled promise rejection");
    shutdown("unhandledRejection", 1);
  });

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  start().catch((err) => {
    logger.fatal({ err }, "Failed to start server");
    shutdown("startupFailure", 1);
  });
}

module.exports = app;