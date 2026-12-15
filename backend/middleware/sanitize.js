"use strict";

/**
 * middleware/sanitize.js
 * ------------------------------------------------------------
 * NoSQL injection və prototype pollution qarşısı.
 * Body-dən "$" ilə başlayan və "." olan açarları silir:
 *
 *   { "email": { "$gt": "" } }  →  { "email": {} }   (Joi sonra bunu rədd edir)
 *
 * Qeyd: express-mongo-sanitize paketi Express 5 ilə uyğun deyil
 * (req.query read-only-dir), ona görə öz yüngül versiyamızı yazırıq.
 * Express 5-in default "simple" query parser-i onsuz da iç-içə obyekt yaratmır.
 */

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_DEPTH = 10;

function clean(value, depth = 0) {
  if (depth > MAX_DEPTH || value === null || typeof value !== "object") return;

  if (Array.isArray(value)) {
    for (const item of value) clean(item, depth + 1);
    return;
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) {
      delete value[key];
    } else {
      clean(value[key], depth + 1);
    }
  }
}

function sanitize(req, _res, next) {
  if (req.body && typeof req.body === "object") clean(req.body);
  next();
}

module.exports = sanitize;
