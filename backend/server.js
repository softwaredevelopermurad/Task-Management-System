"use strict";

/**
 * server.js — GİRİŞ NÖQTƏSİ
 * ------------------------------------------------------------
 * 1. Config və logger yüklənir (config səhvdirsə — dərhal dayanır)
 * 2. Qlobal xəta tutucuları qurulur
 * 3. MongoDB-yə qoşulur (retry ilə)
 * 4. HTTP server timeout-larla başladılır
 * 5. SIGINT/SIGTERM gələndə "graceful shutdown":
 *    yeni sorğu qəbul edilmir, başlanmış sorğular bitirilir,
 *    DB bağlantısı səliqəli bağlanır.
 */

const http = require("node:http");
const config = require("./config/env");
const logger = require("./config/logger");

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

  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
        server.closeIdleConnections(); // keep-alive bağlantıları gözləməsin
      });
      logger.info("HTTP server closed");
    }

    const { disconnectDB } = require("./config/database");
    await disconnectDB();
  } catch (err) {
    logger.error({ err }, "Error during shutdown");
    exitCode = 1;
  } finally {
    clearTimeout(forceExit);
    logger.info("Shutdown complete");
    process.exit(exitCode);
  }
}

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

async function start() {
  const { connectDB } = require("./config/database");
  const app = require("./app");

  await connectDB();

  server = http.createServer(app);

  // Timeout-lar: yavaş/ilişmiş client-lər serveri "dondura" bilməsin (Slowloris qarşısı)
  server.requestTimeout = 30_000; // bütün sorğu maks. 30 san
  server.headersTimeout = 20_000; // header-lər 20 san ərzində gəlməlidir
  server.keepAliveTimeout = 65_000; // load balancer-in (60 san) timeout-undan böyük olmalıdır

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.fatal(
        `Port ${config.port} is already in use. Stop the other process or change PORT in .env`,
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

start().catch((err) => {
  logger.fatal({ err }, "Failed to start server");
  shutdown("startupFailure", 1);
});
