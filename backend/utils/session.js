"use strict";

/**
 * utils/session.js
 * ------------------------------------------------------------
 * Sessiya (refresh token) idarəsi: yaratmaq, yeniləmək (rotation),
 * ləğv etmək, cookie yazmaq/silmək.
 *
 * Ümumi axın:
 *  1. Login/register → createSession(): bazaya token hash-i yazılır,
 *     brauzerə httpOnly cookie göndərilir, access token qaytarılır.
 *  2. Access token bitir (15 dəq) → frontend POST /auth/refresh çağırır →
 *     rotateRefreshToken(): köhnə token ləğv olunur, yenisi verilir.
 *  3. Logout → revokeSession(); "bütün cihazlardan çıx" → revokeAllSessions().
 */

const config = require("../config/env");
const logger = require("../config/logger");
const RefreshToken = require("../models/RefreshToken");
const AppError = require("./AppError");
const { signAccessToken, generateRefreshToken, hashToken } = require("./token");

// Bir günün millisaniyə ilə uzunluğu
const DAY_MS = 24 * 60 * 60 * 1000;

// Eyni token bu müddət ərzində ikinci dəfə gəlsə (məs. iki tab eyni anda refresh etdi),
// bunu oğurluq saymırıq — sadəcə 401 qaytarırıq, bütün sessiyaları silmirik.
const REUSE_GRACE_MS = 30 * 1000;

// Cookie yalnız /api/v1/auth/... ünvanlarına göndərilir (refresh, logout).
// Digər API sorğularında (/tasks, /projects) brauzer onu ümumiyyətlə göndərmir —
// token daha az "gəzir", daha az risk.
const COOKIE_PATH = "/api/v1/auth";

/**
 * Refresh cookie-nin parametrləri (yazmaq və silmək üçün EYNİ olmalıdır —
 * fərqli path/sameSite ilə clearCookie cookie-ni silə bilməz).
 *  httpOnly — JavaScript (document.cookie) oxuya bilmir → XSS ilə oğurlanmır
 *  secure   — yalnız HTTPS ilə göndərilir (production-da)
 *  sameSite — başqa saytdan gələn sorğularda göndərilməsin (CSRF qarşısı)
 */
function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: COOKIE_PATH,
  };
}

/** Refresh token-i cookie-yə yazır (maxAge — cookie-nin brauzerdə yaşama müddəti) */
function setRefreshCookie(res, token) {
  res.cookie(config.refreshToken.cookieName, token, {
    ...cookieOptions(),
    maxAge: config.refreshToken.expiresDays * DAY_MS,
  });
}

/** Refresh cookie-ni brauzerdən silir (logout, etibarsız token və s.) */
function clearRefreshCookie(res) {
  res.clearCookie(config.refreshToken.cookieName, cookieOptions());
}

/**
 * Sorğudan refresh token-i götürür:
 *  1) cookie-dən (brauzer) — əsas yol
 *  2) body.refreshToken-dən — cookie ilə işləməyən mobil tətbiqlər üçün
 * Heç birində yoxdursa — null.
 */
function getRefreshTokenFromRequest(req) {
  return (
    req.cookies?.[config.refreshToken.cookieName] ??
    req.body?.refreshToken ??
    null
  );
}

/** Yeni sessiyanın bitmə vaxtı: indidən REFRESH_TOKEN_EXPIRES_DAYS gün sonra */
function newExpiryDate() {
  return new Date(Date.now() + config.refreshToken.expiresDays * DAY_MS);
}

/**
 * Sessiyanın açıldığı IP və cihaz məlumatı.
 * userAgent 300 simvolla kəsilir — çox uzun header bazanı doldurmasın.
 */
function clientInfo(req) {
  return {
    createdByIp: req.ip,
    userAgent: (req.get("user-agent") ?? "").slice(0, 300),
  };
}

/**
 * Bir istifadəçinin aktiv sessiya sayını məhdudlaşdırır (DB şişməsin).
 * Ən yeni maxActiveSessions (10) sessiya saxlanılır, qalanları silinir:
 *   aktiv sessiyaları yenidən köhnəyə sırala → ilk 10-u ötür (skip) →
 *   qalanların _id-lərini götür → sil.
 * Yəni 11-ci cihazdan login olanda ən köhnə cihaz çıxarılır.
 */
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

/**
 * Yeni sessiya: access token qaytarır, refresh token-i cookie-yə yazır.
 * Login, register və şifrə dəyişmədən sonra çağırılır.
 *
 * @returns {Promise<{ accessToken: string }>}
 */
async function createSession(user, req, res) {
  const refreshToken = generateRefreshToken(); // açıq token (yalnız cookie-yə gedir)

  // Bazaya token-in özü yox, HASH-i yazılır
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
 *
 * Necə işləyir:
 *  1. Gələn token-in hash-i ilə AKTİV (ləğv olunmamış, vaxtı keçməmiş) sessiya
 *     axtarılır və BİR əməliyyatda ləğv edilir (revokedAt = now,
 *     replacedByHash = yeni token-in hash-i).
 *  2. Tapılmadısa — səbəbi araşdırılır:
 *     a) token heç yoxdur və ya vaxtı keçib → sadəcə 401
 *     b) token son 30 san-də rotation olub → paralel tab, 401, cookie silinmir
 *        (digər tab artıq yeni cookie alıb, onu silməyək)
 *     c) token çoxdan ləğv olunub və yenə gəlir → OĞURLUQ ŞÜBHƏSİ:
 *        istifadəçinin BÜTÜN sessiyaları ləğv edilir
 *  3. Tapıldısa — { userId, issue } qaytarılır. Yeni token hələ verilmir:
 *     controller əvvəlcə istifadəçinin aktiv olduğunu yoxlayır, sonra
 *     issue(user) çağırır.
 *
 * @returns {Promise<{ userId: string, issue: (user) => Promise<{ accessToken: string }> }>}
 */
async function rotateRefreshToken(rawToken, req, res) {
  if (!rawToken) {
    throw AppError.unauthorized("Refresh token is missing", {
      code: "REFRESH_TOKEN_MISSING",
    });
  }

  const tokenHash = hashToken(rawToken);
  // Yeni token əvvəlcədən yaradılır ki, onun hash-i köhnə qeydə yazılsın
  const newRawToken = generateRefreshToken();
  const newHash = hashToken(newRawToken);
  const now = new Date();

  // Axtar + ləğv et — bir atomik əməliyyatda. İki sorğu eyni anda gəlsə,
  // yalnız biri sənədi tapacaq (digəri üçün revokedAt artıq null deyil).
  // Default olaraq DƏYİŞİKLİKDƏN ƏVVƏLKİ sənəd qaytarılır — bizə yalnız user lazımdır.
  const current = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now, replacedByHash: newHash } },
  ).lean();

  if (!current) {
    // Aktiv sessiya tapılmadı — bu token ümumiyyətlə bazada varmı?
    const existing = await RefreshToken.findOne({ tokenHash }).lean();
    // Son 30 saniyədə normal rotation olubsa — paralel sorğudur, oğurluq deyil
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
    /**
     * Yeni sessiya qeydini yaradır, yeni refresh token-i cookie-yə yazır
     * və yeni access token qaytarır. Closure: newRawToken / newHash yuxarıda
     * yaradılan dəyərlərdir (köhnə qeydin replacedByHash-i ilə uyğun gəlir).
     */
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

/**
 * Bir sessiyanı ləğv edir (POST /auth/logout).
 * Token yoxdursa və ya artıq ləğv olunubsa — heç nə etmir, xəta da atmır.
 */
async function revokeSession(rawToken) {
  if (!rawToken) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

/**
 * İstifadəçinin BÜTÜN aktiv sessiyalarını ləğv edir.
 * Harada çağırılır: logout-all, şifrə dəyişmə, admin istifadəçini
 * deaktiv edəndə, token oğurluğu şübhəsi.
 * Qeyd: artıq verilmiş access token-lər bitənə qədər (maks. 15 dəq) işləyir,
 * amma yeni access token almaq mümkün olmur.
 */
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
