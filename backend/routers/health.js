"use strict";

/**
 * routers/health.js
 * ------------------------------------------------------------
 * GET /health        — liveness: proses işləyirmi? (həmişə 200)
 * GET /health/ready  — readiness: DB-yə qoşuludurmu? (yox → 503)
 *
 * Docker / Kubernetes / load balancer bunları yoxlayıb
 * "ilişmiş" instansiyanı avtomatik yenidən başladır.
 */

const express = require("express");
const { isDBConnected } = require("../config/database");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.get("/ready", (_req, res) => {
  const dbReady = isDBConnected();
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? "ready" : "not_ready",
    checks: { database: dbReady ? "up" : "down" },
  });
});

module.exports = router;
