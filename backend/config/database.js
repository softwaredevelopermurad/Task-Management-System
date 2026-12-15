"use strict";

/**
 * config/database.js
 * ------------------------------------------------------------
 * MongoDB bağlantısı:
 *  - İlk qoşulmada retry (exponential backoff) — DB bir neçə saniyə gec
 *    qalxsa (məs. Docker-də) server çökmür, gözləyir.
 *  - Connection pool və timeout-lar — sorğular sonsuza qədər "asılı" qalmır.
 *  - Bağlantı hadisələri loglanır (disconnected / reconnected).
 */

const mongoose = require("mongoose");
const config = require("./env");
const logger = require("./logger");

mongoose.set("strictQuery", true);

const MAX_RETRIES = 5;
const MAX_DELAY_MS = 15_000;

const connectionOptions = {
  maxPoolSize: 20, // eyni anda maksimum 20 açıq bağlantı
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5_000, // DB tapılmasa 5 san sonra xəta (donma yox)
  socketTimeoutMS: 45_000, // ilişib qalmış sorğunu kəs
  heartbeatFrequencyMS: 10_000,
};

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  const { connection } = mongoose;
  connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  connection.on("reconnected", () => logger.info("MongoDB reconnected"));
  connection.on("error", (err) =>
    logger.error({ err }, "MongoDB connection error"),
  );
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectDB() {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await mongoose.connect(config.mongo.uri, connectionOptions);
      attachConnectionListeners(); // ilk uğurlu qoşulmadan sonra (retry zamanı səs-küy olmasın)
      logger.info(
        { host: mongoose.connection.host, db: mongoose.connection.name },
        "MongoDB connected",
      );
      return mongoose.connection;
    } catch (err) {
      logger.error(
        { err: { message: err.message }, attempt },
        "MongoDB connection attempt failed",
      );
      if (attempt >= MAX_RETRIES) throw err;

      const delay = Math.min(1000 * 2 ** attempt, MAX_DELAY_MS);
      logger.info(`Retrying MongoDB connection in ${delay / 1000}s...`);
      await sleep(delay);
    }
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    logger.info("MongoDB connection closed");
  }
}

function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, disconnectDB, isDBConnected };
