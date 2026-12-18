/**
 * controllers/auth.js
 * ------------------------------------------------------------
 * Autentifikasiya (giriş/çıxış) endpoint-lərinin məntiqi.
 *
 *   POST /api/v1/auth/register    — qeydiyyat
 *   POST /api/v1/auth/login       — giriş
 *   POST /api/v1/auth/refresh     — yeni access token (refresh token cookie ilə)
 *   POST /api/v1/auth/logout      — bu cihazdan çıxış
 *   POST /api/v1/auth/logout-all  — bütün cihazlardan çıxış
 *
 * Token sistemi (qısaca):
 *   access token  — 15 dəqiqəlik JWT; cavabın JSON-unda qaytarılır. Frontend
 *                   onu yaddaşda saxlayıb hər sorğuda
 *                   "Authorization: Bearer <token>" header-i ilə göndərir.
 *   refresh token — 7 günlük təsadüfi mətn; httpOnly cookie-də saxlanılır
 *                   (JavaScript oxuya bilmir). Access token bitəndə /refresh
 *                   ilə yenisini almaq üçündür.
 *
 * Qeyd: Express 5 async xətaları özü tutur — try/catch və ya
 * asyncHandler lazım deyil. Sadəcə `throw` edirik.
 *
 * Gələn body-lər artıq validate middleware-i ilə yoxlanıb (validators/auth.js):
 * burada e-poçtun formatı, şifrənin uzunluğu və s. artıq düzgündür.
 */

const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const config = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { sendSuccess } = require("../utils/apiResponse");
const {
  createSession, // yeni sessiya: refresh cookie + access token
  rotateRefreshToken, // refresh token-i dəyişdirir (köhnəsi ləğv, yenisi verilir)
  revokeSession, // bir sessiyanı ləğv edir
  revokeAllSessions, // istifadəçinin bütün sessiyalarını ləğv edir
  clearRefreshCookie, // brauzerdəki refresh cookie-ni silir
  getRefreshTokenFromRequest, // token-i cookie-dən (və ya body-dən) götürür
} = require("../utils/session");

// Timing attack qarşısı: e-poçt mövcud olmasa da bcrypt.compare işləsin,
// cavab müddətindən "bu e-poçt qeydiyyatdadır" nəticəsi çıxarmaq olmasın.
//
// Problem: e-poçt bazada YOXDURSA və bcrypt.compare-i atlasaq, cavab ~1 ms-də
// gələr; VARSA bcrypt ~200 ms çəkər. Hücumçu cavab müddətinə baxıb hansı
// e-poçtların qeydiyyatda olduğunu öyrənə bilər.
// Həll: istifadəçi yoxdursa, saxta (dummy) hash ilə müqayisə edirik — hər iki
// halda cavab müddəti təxminən eyni olur.
let dummyHashPromise;

/**
 * Saxta hash-i qaytarır. İlk çağırışda BİR dəfə yaradılır, sonra yaddaşdan
 * götürülür (??= — "yalnız boşdursa mənimsət" operatoru).
 * Hash-in özü yox, Promise saxlanılır: eyni anda gələn iki sorğu onu iki
 * dəfə yaratmasın, ikisi də eyni Promise-i gözləsin.
 */
function getDummyHash() {
  dummyHashPromise ??= bcrypt.hash(
    crypto.randomBytes(16).toString("hex"),
    config.bcryptSaltRounds,
  );
  return dummyHashPromise;
}

/**
 * POST /auth/register — yeni istifadəçi yaradır və dərhal daxil edir.
 * Body:  { name, email, password }
 * Cavab: 201 { user, accessToken } + refresh token cookie
 * Xəta:  409 EMAIL_TAKEN — bu e-poçt artıq qeydiyyatdadır
 */
async function register(req, res) {
  const { name, email, password } = req.body;

  // exists() bütün sənədi yox, yalnız { _id } qaytarır — yüngül yoxlama
  if (await User.exists({ email })) {
    throw AppError.conflict("Email is already registered", {
      code: "EMAIL_TAKEN",
    });
  }

  // Yarış vəziyyəti (eyni anda 2 sorğu) olsa, unique index 11000 atır → errorHandler 409 qaytarır
  // Şifrə burada açıq mətndir — User modelinin pre("save") hook-u onu bcrypt ilə hash-ləyir.
  // role göndərilmir → default "user" (validator onsuz da body-dən role-u silir)
  const user = await User.create({ name, email, password });
  // Sessiya: refresh token cookie-yə yazılır, access token qaytarılır
  const { accessToken } = await createSession(user, req, res);

  // user JSON-a çevriləndə password avtomatik silinir (User modelindəki toJSON)
  return sendSuccess(res, {
    statusCode: 201,
    message: "Registration successful",
    data: { user, accessToken },
  });
}

/**
 * POST /auth/login
 * Body:  { email, password }
 * Cavab: 200 { user, accessToken } + refresh token cookie
 *
 * Xətalar:
 *   401 INVALID_CREDENTIALS — e-poçt və ya şifrə səhvdir (hansının səhv olduğu
 *                             BİLƏRƏKDƏN deyilmir — e-poçt siyahısı çıxarılmasın)
 *   403 ACCOUNT_DISABLED    — hesab admin tərəfindən deaktiv edilib
 */
async function login(req, res) {
  const { email, password } = req.body;

  // password modeldə select:false-dur, ona görə "+password" ilə açıq istəyirik
  const user = await User.findOne({ email }).select("+password");
  // İstifadəçi yoxdursa belə bcrypt.compare işləyir (dummy hash ilə) — timing attack qarşısı
  const passwordOk = await bcrypt.compare(
    password,
    user?.password ?? (await getDummyHash()),
  );

  if (!user || !passwordOk) {
    throw AppError.unauthorized("Invalid email or password", {
      code: "INVALID_CREDENTIALS",
    });
  }
  // Aktivlik ŞİFRƏDƏN SONRA yoxlanılır: şifrəni bilməyən biri
  // "bu hesab bloklanıb" məlumatını öyrənə bilməsin
  if (!user.isActive) {
    throw AppError.forbidden("Your account has been deactivated", {
      code: "ACCOUNT_DISABLED",
    });
  }

  // Son giriş vaxtı. user.save() yox, updateOne: yalnız bir sahə yazılır və
  // pre("save") hook-ları (şifrə hash-ləmə) lazımsız yerə işə düşmür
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

/**
 * POST /auth/refresh — access token bitəndə frontend bunu çağırır.
 * Refresh token cookie-dən (mobil tətbiqlər üçün body-dən də) götürülür.
 * Cavab: 200 { user, accessToken } + YENİ refresh token cookie
 *
 * İki mərhələ:
 *  1) rotateRefreshToken — köhnə token yoxlanır və ATOMİK şəkildə ləğv edilir
 *  2) istifadəçi hələ də mövcud və aktivdirsə → rotation.issue() yeni token-ləri verir
 * Beləliklə deaktiv edilmiş istifadəçi refresh ilə sistemdə qala bilmir.
 */
async function refresh(req, res) {
  const rotation = await rotateRefreshToken(
    getRefreshTokenFromRequest(req),
    req,
    res,
  );

  // Yalnız lazımi sahələr (password heç vaxt gəlmir)
  const user = await User.findById(rotation.userId).select(
    "name email role isActive",
  );
  if (!user || !user.isActive) {
    clearRefreshCookie(res); // brauzerdə yararsız cookie qalmasın
    throw AppError.unauthorized("User no longer exists or is deactivated", {
      code: "USER_INACTIVE",
    });
  }

  // Yeni refresh token (cookie-yə) + yeni access token
  const { accessToken } = await rotation.issue(user);
  return sendSuccess(res, { data: { user, accessToken } });
}

/**
 * POST /auth/logout — yalnız BU cihazın sessiyasını bağlayır.
 *
 * protect middleware-i YOXDUR: access token artıq bitmiş olsa da istifadəçi
 * çıxış edə bilməlidir. Sessiya refresh token-ə görə tapılır.
 * Token yoxdursa / etibarsızdırsa da xəta vermir — sadəcə cookie silinir.
 */
async function logout(req, res) {
  await revokeSession(getRefreshTokenFromRequest(req));
  clearRefreshCookie(res);
  return sendSuccess(res, { message: "Logged out" });
}

/**
 * POST /auth/logout-all — bütün cihazlardan çıxış (məs. telefon itəndə).
 * protect lazımdır: kimin sessiyalarını ləğv etdiyimizi req.user-dən bilirik.
 *
 * Qeyd: artıq verilmiş access token-lər müddəti bitənə qədər (maks. 15 dəq)
 * işləyir — JWT-ni geri çağırmaq olmur. Amma heç bir cihaz yeni token
 * ala bilməyəcək (refresh token-lər ləğv olunub).
 */
async function logoutAll(req, res) {
  await revokeAllSessions(req.user._id);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: "Logged out from all devices" });
}

module.exports = { register, login, refresh, logout, logoutAll };
