"use strict";

/**
 * models/RefreshToken.js
 * ------------------------------------------------------------
 * Hər giriş (login) = bir sessiya = bir refresh token.
 *
 *  - Token-in özü yox, yalnız SHA-256 hash-i saxlanılır: DB oğurlansa belə
 *    token-lərdən istifadə etmək olmur.
 *  - Hər refresh-də token dəyişir (rotation). Köhnə token yenidən gəlsə,
 *    bu oğurluq əlamətidir — istifadəçinin bütün sessiyaları ləğv edilir.
 *  - TTL index: vaxtı keçmiş token-ləri MongoDB özü avtomatik silir.
 */

const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedByHash: {
      type: String,
      default: null,
    },
    createdByIp: String,
    userAgent: String,
  },
  { timestamps: true },
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
