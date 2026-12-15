"use strict";

/**
 * controllers/auth.js
 * ------------------------------------------------------------
 * POST /auth/register    — qeydiyyat
 * POST /auth/login       — giriş
 * POST /auth/refresh     — yeni access token (refresh token cookie ilə)
 * POST /auth/logout      — bu cihazdan çıxış
 * POST /auth/logout-all  — bütün cihazlardan çıxış
 *
 * Qeyd: Express 5 async xətaları özü tutur — try/catch və ya
 * asyncHandler lazım deyil. Sadəcə `throw` edirik.
 */

const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const config = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { sendSuccess } = require("../utils/apiResponse");
const {
  createSession,
  rotateRefreshToken,
  revokeSession,
  revokeAllSessions,
  clearRefreshCookie,
  getRefreshTokenFromRequest,
} = require("../utils/session");

// Timing attack qarşısı: e-poçt mövcud olmasa da bcrypt.compare işləsin,
// cavab müddətindən "bu e-poçt qeydiyyatdadır" nəticəsi çıxarmaq olmasın.
let dummyHashPromise;
function getDummyHash() {
  dummyHashPromise ??= bcrypt.hash(
    crypto.randomBytes(16).toString("hex"),
    config.bcryptSaltRounds,
  );
  return dummyHashPromise;
}

async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    throw AppError.conflict("Email is already registered", {
      code: "EMAIL_TAKEN",
    });
  }

  // Yarış vəziyyəti (eyni anda 2 sorğu) olsa, unique index 11000 atır → errorHandler 409 qaytarır
  const user = await User.create({ name, email, password });
  const { accessToken } = await createSession(user, req, res);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Registration successful",
    data: { user, accessToken },
  });
}

async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  const passwordOk = await bcrypt.compare(
    password,
    user?.password ?? (await getDummyHash()),
  );

  if (!user || !passwordOk) {
    throw AppError.unauthorized("Invalid email or password", {
      code: "INVALID_CREDENTIALS",
    });
  }
  if (!user.isActive) {
    throw AppError.forbidden("Your account has been deactivated", {
      code: "ACCOUNT_DISABLED",
    });
  }

  await User.updateOne(
    { _id: user._id },
    { $set: { lastLoginAt: new Date() } },
  );
  const { accessToken } = await createSession(user, req, res);

  return sendSuccess(res, {
    message: "Login successful",
    data: { user, accessToken },
  });
}

async function refresh(req, res) {
  const rotation = await rotateRefreshToken(
    getRefreshTokenFromRequest(req),
    req,
    res,
  );

  const user = await User.findById(rotation.userId).select(
    "name email role isActive",
  );
  if (!user || !user.isActive) {
    clearRefreshCookie(res);
    throw AppError.unauthorized("User no longer exists or is deactivated", {
      code: "USER_INACTIVE",
    });
  }

  const { accessToken } = await rotation.issue(user);
  return sendSuccess(res, { data: { user, accessToken } });
}

async function logout(req, res) {
  await revokeSession(getRefreshTokenFromRequest(req));
  clearRefreshCookie(res);
  return sendSuccess(res, { message: "Logged out" });
}

async function logoutAll(req, res) {
  await revokeAllSessions(req.user._id);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: "Logged out from all devices" });
}

module.exports = { register, login, refresh, logout, logoutAll };
