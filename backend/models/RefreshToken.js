/**
 * models/RefreshToken.js
 * ------------------------------------------------------------
 * Sessiyalar ("refreshtokens" kolleksiyası).
 * Hər giriş (login) = bir sessiya = bir refresh token.
 *
 *  - Token-in özü yox, yalnız SHA-256 hash-i saxlanılır: DB oğurlansa belə
 *    token-lərdən istifadə etmək olmur.
 *  - Hər refresh-də token dəyişir (rotation). Köhnə token yenidən gəlsə,
 *    bu oğurluq əlamətidir — istifadəçinin bütün sessiyaları ləğv edilir.
 *  - TTL index: vaxtı keçmiş token-ləri MongoDB özü avtomatik silir.
 *
 * Bu modellə işləyən bütün məntiq utils/session.js-dədir.
 */

const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema(
  {
    // Sessiyanın sahibi. index: true — "istifadəçinin bütün sessiyalarını
    // ləğv et" (logout-all, şifrə dəyişmə) sorğusu sürətli olsun
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Token-in SHA-256 hash-i (64 hex simvol). unique → token hash-ə görə
    // tez tapılır və eyni hash iki dəfə yazıla bilməz
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    // Token-in bitmə vaxtı (TTL index bu sahəyə baxır)
    expiresAt: {
      type: Date,
      required: true,
    },
    // Ləğv olunma vaxtı. null → sessiya aktivdir.
    // Doludursa → logout edilib, rotation olub və ya bütün sessiyalar ləğv edilib
    revokedAt: {
      type: Date,
      default: null,
    },
    // Rotation zamanı bu token-in yerinə verilən YENİ token-in hash-i.
    // Doludursa — token normal şəkildə dəyişdirilib (reuse yoxlaması üçün lazımdır)
    replacedByHash: {
      type: String,
      default: null,
    },
    // Sessiyanın açıldığı IP və brauzer/cihaz — "aktiv sessiyalar" siyahısı
    // göstərmək və şübhəli girişləri izləmək üçün
    createdByIp: String,
    userAgent: String,
  },
  { timestamps: true }, // createdAt (köhnə sessiyaları silərkən sıralama üçün), updatedAt
);

// TTL (Time To Live) index: expiresAt vaxtı keçəndən sonra MongoDB sənədi
// ÖZÜ silir (expireAfterSeconds: 0 → elə expiresAt anında).
// MongoDB bu yoxlamanı ~60 saniyədən bir edir, yəni silinmə bir az gecikə bilər —
// ona görə kodda da expiresAt > now şərti ayrıca yoxlanılır.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
