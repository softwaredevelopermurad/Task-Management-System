"use strict";

/**
 * utils/session.js
 * ------------------------------------------------------------
 * Sessiya (refresh token) idarəsi: yaratmaq, yeniləmək (rotation),
 * ləğv etmək, cookie yazmaq/silmək.
 */

const config = require("../config/env");
const logger = require("../config/logger");
const RefreshToken = require("../models/RefreshToken");
const AppError = require("./AppError");
const { signAccessToken, generateRefreshToken, hashToken } = require("./token");

const DAY_MS = 24 * 60 * 60 * 1000;

// Eyni token bu müddət ərzində ikinci dəfə gəlsə (məs. iki tab eyni anda refresh etdi),
// bunu oğurluq saymırıq — sadəcə 401 qaytarırıq, bütün sessiyaları silmirik.
const REUSE_GRACE_MS = 30 * 1000;

const COOKIE_PATH = "/api/v1/auth";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: COOKIE_PATH,
  };
}

function setRefreshCookie(res, token) {
  res.cookie(config.refreshToken.cookieName, token, {
    ...cookieOptions(),
    maxAge: config.refreshToken.expiresDays * DAY_MS,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(config.refreshToken.cookieName, cookieOptions());
}

function getRefreshTokenFromRequest(req) {
  return (
    req.cookies?.[config.refreshToken.cookieName] ??
    req.body?.refreshToken ??
    null
  );
}

function newExpiryDate() {
  return new Date(Date.now() + config.refreshToken.expiresDays * DAY_MS);
}

function clientInfo(req) {
  return {
    createdByIp: req.ip,
    userAgent: (req.get("user-agent") ?? "").slice(0, 300),
  };
}

/** Bir istifadəçinin aktiv sessiya sayını məhdudlaşdırır (DB şişməsin) */
async function pruneOldSessions(userId) {
  const extra = await RefreshToken.find({ user: userId, revokedAt: null })
    .sort({ createdAt: -1 })
    .skip(config.refreshToken.maxActiveSessions)
    .select("_id")
    .lean();

  if (extra.length) {
    await RefreshToken.deleteMany({ _id: { $in: extra.map((t) => t._id) } });
  }
}

/** Yeni sessiya: access token qaytarır, refresh token-i cookie-yə yazır */
async function createSession(user, req, res) {
  const refreshToken = generateRefreshToken();

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: newExpiryDate(),
    ...clientInfo(req),
  });

  await pruneOldSessions(user._id);

  setRefreshCookie(res, refreshToken);
  return { accessToken: signAccessToken(user) };
}

/**
 * Refresh token rotation.
 * Atomik findOneAndUpdate: eyni token iki paralel sorğuda iki dəfə istifadə oluna bilməz.
 * @returns {Promise<{ userId: string, issue: (user) => Promise<{ accessToken: string }> }>}
 */
async function rotateRefreshToken(rawToken, req, res) {
  if (!rawToken) {
    throw AppError.unauthorized("Refresh token is missing", {
      code: "REFRESH_TOKEN_MISSING",
    });
  }

  const tokenHash = hashToken(rawToken);
  const newRawToken = generateRefreshToken();
  const newHash = hashToken(newRawToken);
  const now = new Date();

  const current = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now, replacedByHash: newHash } },
  ).lean();

  if (!current) {
    const existing = await RefreshToken.findOne({ tokenHash }).lean();
    const recentlyRotated =
      existing?.revokedAt &&
      existing.replacedByHash &&
      now - existing.revokedAt < REUSE_GRACE_MS;

    if (existing?.revokedAt && !recentlyRotated) {
      // Köhnə (artıq istifadə olunmuş) token yenidən gəldi → ehtimal ki, oğurlanıb
      await revokeAllSessions(existing.user);
      logger.warn(
        { userId: String(existing.user) },
        "Refresh token reuse detected — all sessions revoked",
      );
    }

    if (!recentlyRotated) clearRefreshCookie(res);
    throw AppError.unauthorized("Invalid or expired refresh token", {
      code: "INVALID_REFRESH_TOKEN",
    });
  }

  return {
    userId: String(current.user),
    async issue(user) {
      await RefreshToken.create({
        user: user._id,
        tokenHash: newHash,
        expiresAt: newExpiryDate(),
        ...clientInfo(req),
      });
      setRefreshCookie(res, newRawToken);
      return { accessToken: signAccessToken(user) };
    },
  };
}

async function revokeSession(rawToken) {
  if (!rawToken) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

async function revokeAllSessions(userId) {
  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

module.exports = {
  createSession,
  rotateRefreshToken,
  revokeSession,
  revokeAllSessions,
  clearRefreshCookie,
  getRefreshTokenFromRequest,
};
