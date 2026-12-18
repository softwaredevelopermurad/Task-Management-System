/**
 * middleware/auth.js
 * ------------------------------------------------------------
 * Autentifikasiya və avtorizasiya middleware-ləri:
 *
 *  protect   — "Authorization: Bearer <accessToken>" header-ini yoxlayır,
 *              uğurlu olsa req.user obyektini yaradır. Qorunan bütün
 *              route-lardan əvvəl qoyulur.
 *  authorize — sistem rolunu yoxlayır (məs. yalnız admin). Həmişə protect-dən
 *              SONRA gəlməlidir, çünki req.user-ə ehtiyacı var.
 *
 * Frontend üçün: error.code === 'TOKEN_EXPIRED' gələrsə,
 * POST /api/v1/auth/refresh çağırıb sorğunu təkrarlayın.
 *
 * protect-in qaytardığı xəta kodları (hamısı 401):
 *   NO_TOKEN         — header yoxdur və ya formatı səhvdir
 *   TOKEN_EXPIRED    — token-in vaxtı bitib → refresh edin
 *   INVALID_TOKEN    — imza səhvdir / token saxtadır / formatı pozuqdur
 *   USER_INACTIVE    — istifadəçi silinib və ya deaktiv edilib
 *   PASSWORD_CHANGED — token şifrə dəyişməzdən ƏVVƏL verilib
 */

const User = require("../models/User");
const AppError = require("../utils/AppError");
const { verifyAccessToken } = require("../utils/token");

/**
 * Header-dən token-i çıxarır:
 *   "Bearer eyJhbGci..." → "eyJhbGci..."
 * "bearer" kiçik hərflə yazılsa da qəbul edilir.
 * Header yoxdursa, sxem "Bearer" deyilsə və ya token boşdursa → null.
 */
function extractBearerToken(req) {
  const header = req.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token.trim() : null;
}

/**
 * protect — giriş tələb olunan route-ları qoruyur.
 *
 * Uğurlu olsa req.user = { id, _id, name, email, role } yaradır.
 *   id  — string ("665f..."), müqayisə üçün rahatdır
 *   _id — ObjectId, Mongo sorğuları üçün
 *
 * Express 5: async middleware-dəki xətalar avtomatik errorHandler-ə ötürülür
 * (ona görə burada next(err) yox, sadəcə throw yazırıq).
 */
async function protect(req, _res, next) {
  // 1) Token var?
  const token = extractBearerToken(req);
  if (!token)
    throw AppError.unauthorized("Authentication required", {
      code: "NO_TOKEN",
    });

  // 2) Token etibarlıdır? (imza, vaxt, issuer, audience)
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    // Vaxtı bitib → frontend refresh etməlidir (xüsusi kod)
    if (err.name === "TokenExpiredError") {
      throw AppError.unauthorized("Access token expired", {
        code: "TOKEN_EXPIRED",
      });
    }
    // Qalan hər şey (saxta imza, pozulmuş token...) — etibarsız
    throw AppError.unauthorized("Invalid access token", {
      code: "INVALID_TOKEN",
    });
  }

  // 3) İstifadəçi hələ də mövcud və aktivdir?
  // Hər sorğuda DB yoxlaması: bloklanmış istifadəçi və ya şifrəsi dəyişmiş
  // istifadəçinin köhnə token-i dərhal işləməz olur. (lean + _id index → çox sürətli)
  // payload.sub — token-in içindəki istifadəçi id-si
  const user = await User.findById(payload.sub)
    .select("name email role isActive passwordChangedAt")
    .lean();

  if (!user || !user.isActive) {
    throw AppError.unauthorized("User no longer exists or is deactivated", {
      code: "USER_INACTIVE",
    });
  }

  // 4) Token şifrə dəyişməzdən ƏVVƏL verilibsə — etibarsızdır.
  // passwordChangedAt millisaniyədir, payload.iat saniyədir → /1000 ilə müqayisə
  if (
    user.passwordChangedAt &&
    Math.floor(user.passwordChangedAt.getTime() / 1000) > payload.iat
  ) {
    throw AppError.unauthorized("Password was changed. Please log in again.", {
      code: "PASSWORD_CHANGED",
    });
  }

  // 5) Hər şey qaydasındadır — istifadəçini sorğuya "bağla".
  // Rol token-dən yox, BAZADAN götürülür: admin kimisə adi istifadəçi etsə,
  // dəyişiklik dərhal qüvvəyə minir (token-in bitməsini gözləmədən).
  req.user = {
    id: String(user._id),
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  next();
}

/**
 * authorize — yalnız göstərilən sistem rollarına icazə verir.
 * Funksiya qaytaran funksiyadır (factory): parametr alır, middleware qaytarır.
 *
 * İstifadə: router.get("/", protect, authorize("admin"), controller.listUsers)
 *
 *   req.user yoxdur (protect unudulub) → 401
 *   rol siyahıda yoxdur                → 403
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowedRoles.includes(req.user.role))
      return next(AppError.forbidden());
    return next();
  };
}

module.exports = { protect, authorize };
