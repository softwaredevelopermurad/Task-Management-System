"use strict";

/**
 * utils/token.js
 * ------------------------------------------------------------
 * Access token  — qısa ömürlü JWT (default 15 dəq), Authorization header-də gəlir.
 * Refresh token — uzun ömürlü təsadüfi string, httpOnly cookie-də saxlanılır
 *                 (JavaScript oxuya bilmir → XSS ilə oğurlanmır).
 */

const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const config = require("../config/env");

const ALGORITHM = "HS256";

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, config.jwt.accessSecret, {
    subject: String(user._id),
    expiresIn: config.jwt.accessExpiresIn,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    algorithm: ALGORITHM,
  });
}

/** Etibarsızdırsa JsonWebTokenError / TokenExpiredError atır */
function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret, {
    algorithms: [ALGORITHM], // "alg: none" hücumuna qarşı
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}

function generateRefreshToken() {
  return crypto.randomBytes(48).toString("hex");
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
};
