"use strict";

/**
 * app.js
 * ------------------------------------------------------------
 * Express tətbiqinin qurulması (middleware ardıcıllığı VACİBDİR).
 * Burada server başladılmır — bu, server.js-in işidir.
 * Belə ayrılıq testləri (supertest) asanlaşdırır.
 */

const crypto = require("node:crypto");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const pinoHttp = require("pino-http");

const config = require("./config/env");
const logger = require("./config/logger");
const apiRoutes = require("./routers");
const healthRoutes = require("./routers/health");
const sanitize = require("./middleware/sanitize");
const { apiLimiter } = require("./middleware/rateLimiter");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const AppError = require("./utils/AppError");

const REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;

const app = express();

// Nginx / load balancer arxasında real IP-ni görmək üçün (rate limit buna əsaslanır)
app.set("trust proxy", config.trustProxy);
app.set("query parser", "simple");

// 1) Sorğu ID-si + loglama (hər sorğu izlənə bilsin)
app.use(
  pinoHttp({
    logger,
    genReqId(req, res) {
      const incoming = req.headers["x-request-id"];
      const id =
        typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming)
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
    autoLogging: { ignore: (req) => req.url.startsWith("/health") },
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }),
);

// 2) Təhlükəsizlik header-ləri
app.use(helmet());

// 3) CORS — yalnız icazə verilən frontend ünvanları
app.use(
  cors({
    origin(origin, callback) {
      // origin yoxdursa: Postman, curl, server-to-server sorğular
      if (!origin || config.cors.origins.includes(origin))
        return callback(null, true);
      return callback(
        new AppError(`Origin ${origin} is not allowed by CORS`, 403, {
          code: "CORS_BLOCKED",
        }),
      );
    },
    credentials: true, // refresh token cookie-si üçün
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
    exposedHeaders: ["X-Request-Id", "RateLimit", "RateLimit-Policy"],
    maxAge: 600,
  }),
);

// 4) Cavab sıxılması
app.use(compression());

// 5) Body parser-lər — ölçü limiti ilə (böyük payload serveri yükləməsin)
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());

// 6) NoSQL injection qarşısı
app.use(sanitize);

// 7) Route-lar
app.use("/health", healthRoutes);
app.use("/api/v1", apiLimiter, apiRoutes);

// 8) 404 və mərkəzi xəta idarəsi — HƏMİŞƏ ən sonda
app.use(notFound);
app.use(errorHandler);

module.exports = app;
