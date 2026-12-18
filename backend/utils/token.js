"use strict";

/**
 * utils/token.js
 * ------------------------------------------------------------
 * Token-lərin yaradılması və yoxlanılması.
 *
 * Access token  — qısa ömürlü JWT (default 15 dəq), Authorization header-də gəlir.
 *                 İçində istifadəçi id-si (sub) və rolu var; serverin gizli
 *                 açarı ilə imzalanır — saxtalaşdırmaq mümkün deyil.
 * Refresh token — uzun ömürlü təsadüfi string, httpOnly cookie-də saxlanılır
 *                 (JavaScript oxuya bilmir → XSS ilə oğurlanmır).
 */

const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const config = require("../config/env");

// İmza alqoritmi: HMAC + SHA-256 (bir gizli açarla imzalama və yoxlama)
const ALGORITHM = "HS256";

/**
 * İstifadəçi üçün access token (JWT) yaradır.
 *
 * Token-in içi (payload):
 *   role — istifadəçinin rolu
 *   sub  — subject: istifadəçinin id-si
 *   exp  — bitmə vaxtı (expiresIn-dən hesablanır)
 *   iat  — yaradılma vaxtı (avtomatik)
 *   iss / aud — kim verib / kimin üçündür
 *
 * Qeyd: JWT şifrələnmir, sadəcə imzalanır — içini hər kəs oxuya bilər
 * (jwt.io). Ona görə içinə heç vaxt şifrə və ya gizli məlumat qoyulmur.
 */
function signAccessToken(user) {
  return jwt.sign({ role: user.role }, config.jwt.accessSecret, {
    subject: String(user._id),
    expiresIn: config.jwt.accessExpiresIn,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    algorithm: ALGORITHM,
  });
}

/**
 * Access token-i yoxlayır: imza, bitmə vaxtı, issuer, audience.
 * Uğurludursa payload-ı qaytarır ({ sub, role, iat, exp, ... }).
 *
 * Etibarsızdırsa JsonWebTokenError / TokenExpiredError atır
 * (middleware/auth.js bunları tutub 401 cavabına çevirir).
 */
function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret, {
    // Yalnız HS256 qəbul et — "alg: none" hücumuna qarşı
    // (hücumçu header-də alqoritmi "none" yazıb imzasız token göndərə bilməsin)
    algorithms: [ALGORITHM],
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}

/**
 * Yeni refresh token: 48 təsadüfi bayt → 96 simvolluq hex mətn.
 * crypto.randomBytes kriptoqrafik təhlükəsiz təsadüfi ədəd generatorudur
 * (Math.random() bu iş üçün YARAMAZ — proqnozlaşdırıla bilər).
 * validators/auth.js-də refreshToken uzunluğu məhz 96 hex kimi yoxlanılır.
 */
function generateRefreshToken() {
  return crypto.randomBytes(48).toString("hex");
}

/**
 * Token-in SHA-256 hash-i (64 hex simvol). Bazada token-in özü yox, bu saxlanılır.
 *
 * Niyə bcrypt yox, SHA-256? Şifrələr qısa və proqnozlaşdırıla biləndir, ona
 * görə yavaş bcrypt lazımdır. Refresh token isə 48 baytlıq təsadüfi dəyərdir —
 * onu brute-force ilə tapmaq mümkün deyil, sürətli SHA-256 kifayətdir.
 * Üstəlik SHA-256 həmişə eyni nəticə verir → token-i hash-ə görə bazada
 * birbaşa axtarmaq olur (bcrypt hər dəfə fərqli hash verir).
 */
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
};
