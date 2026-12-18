"use strict";

/**
 * routers/health.js
 * ------------------------------------------------------------
 * GET /health        — liveness: proses işləyirmi? (həmişə 200)
 * GET /health/ready  — readiness: DB-yə qoşuludurmu? (yox → 503)
 *
 * Docker / Kubernetes / load balancer bunları yoxlayıb
 * "ilişmiş" instansiyanı avtomatik yenidən başladır.
 *
 * Fərq:
 *  - liveness  uğursuz → proses donub, YENİDƏN BAŞLAT
 *  - readiness uğursuz → proses sağdır, amma hələ hazır deyil (məs. DB qopub),
 *                        bu instansiyaya TRAFİK GÖNDƏRMƏ (yenidən başlatma)
 *
 * Bu route-lar app.js-də /api/v1-dən kənarda qoşulur: giriş tələb etmir,
 * rate limit-ə düşmür və loglarda görünmür (pino-http ignore).
 */

const express = require("express");
const { isDBConnected } = require("../config/database");

const router = express.Router();

// Liveness: cavab verə bilirsə — sağdır
router.get("/", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    uptime: Math.round(process.uptime()), // proses neçə saniyədir işləyir
    timestamp: new Date().toISOString(),
  });
});

// Readiness: baza bağlantısı varsa 200, yoxdursa 503
router.get("/ready", (_req, res) => {
  const dbReady = isDBConnected();
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? "ready" : "not_ready",
    checks: { database: dbReady ? "up" : "down" },
  });
});

module.exports = router;
