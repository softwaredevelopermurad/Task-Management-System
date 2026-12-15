"use strict";

/**
 * middleware/auth.js
 * ------------------------------------------------------------
 * protect   — "Authorization: Bearer <accessToken>" yoxlayır, req.user yaradır.
 * authorize — sistem rolunu yoxlayır (məs. yalnız admin).
 *
 * Frontend üçün: error.code === 'TOKEN_EXPIRED' gələrsə,
 * POST /api/v1/auth/refresh çağırıb sorğunu təkrarlayın.
 */

const User = require("../models/User");
const AppError = require("../utils/AppError");
const { verifyAccessToken } = require("../utils/token");

function extractBearerToken(req) {
  const header = req.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token.trim() : null;
}

// Express 5: async middleware-dəki xətalar avtomatik errorHandler-ə ötürülür
async function protect(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token)
    throw AppError.unauthorized("Authentication required", {
      code: "NO_TOKEN",
    });

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw AppError.unauthorized("Access token expired", {
        code: "TOKEN_EXPIRED",
      });
    }
    throw AppError.unauthorized("Invalid access token", {
      code: "INVALID_TOKEN",
    });
  }

  // Hər sorğuda DB yoxlaması: bloklanmış istifadəçi və ya şifrəsi dəyişmiş
  // istifadəçinin köhnə token-i dərhal işləməz olur. (lean + _id index → çox sürətli)
  const user = await User.findById(payload.sub)
    .select("name email role isActive passwordChangedAt")
    .lean();

  if (!user || !user.isActive) {
    throw AppError.unauthorized("User no longer exists or is deactivated", {
      code: "USER_INACTIVE",
    });
  }

  if (
    user.passwordChangedAt &&
    Math.floor(user.passwordChangedAt.getTime() / 1000) > payload.iat
  ) {
    throw AppError.unauthorized("Password was changed. Please log in again.", {
      code: "PASSWORD_CHANGED",
    });
  }

  req.user = {
    id: String(user._id),
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  next();
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowedRoles.includes(req.user.role))
      return next(AppError.forbidden());
    return next();
  };
}

module.exports = { protect, authorize };
