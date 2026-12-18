/**
 * controllers/user.js
 * ------------------------------------------------------------
 * İstifadəçi profili və admin üçün istifadəçi idarəsi.
 *
 *   GET    /users/me            — öz profilim
 *   PATCH  /users/me            — profili yenilə (ad)
 *   PATCH  /users/me/password   — şifrəni dəyiş
 *   GET    /users               — [admin] istifadəçilər siyahısı
 *   GET    /users/:userId       — [admin] bir istifadəçi
 *   PATCH  /users/:userId       — [admin] rol / aktivlik dəyiş
 *
 * İstifadəçilər silinmir, deaktiv edilir (isActive=false):
 * onların yaratdığı tapşırıq və şərhlər itməsin.
 */

const User = require("../models/User");
const AppError = require("../utils/AppError");
const { sendSuccess } = require("../utils/apiResponse");
const { createSession, revokeAllSessions } = require("../utils/session");
const {
  getPagination,
  buildPaginationMeta,
  parseSort,
  escapeRegex,
} = require("../utils/pagination");

// ?sort= ilə icazə verilən sahələr
const USER_SORT_FIELDS = {
  name: "name",
  email: "email",
  createdAt: "createdAt",
  lastLoginAt: "lastLoginAt",
};

// Admin siyahısında göstərilən sahələr. .lean() toJSON-u işə salmadığı üçün
// sahələri açıq seçirik — password və passwordChangedAt düşmür
const PUBLIC_FIELDS =
  "name email role isActive lastLoginAt createdAt updatedAt";

/**
 * GET /users/me — daxil olmuş istifadəçinin profili.
 * Tam sənəd çəkilir; JSON-a çevriləndə gizli sahələr toJSON ilə silinir.
 */
async function getMe(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw AppError.notFound("User not found");
  return sendSuccess(res, { data: { user } });
}

/**
 * PATCH /users/me
 * Body: { name }  — yalnız ad dəyişdirilə bilər (validator e-poçt, rol və s. silir)
 */
async function updateMe(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw AppError.notFound("User not found");

  user.set(req.body);
  await user.save(); // save() — sxem yoxlamaları işləsin (minlength və s.)

  return sendSuccess(res, { message: "Profile updated", data: { user } });
}

/**
 * PATCH /users/me/password
 * Body:  { currentPassword, newPassword }
 * Cavab: { accessToken } + yeni refresh token cookie
 *
 * Şifrə dəyişəndən sonra:
 *  - BÜTÜN köhnə sessiyalar (digər cihazlar) ləğv olunur
 *  - köhnə access token-lər də dərhal işləməz olur (passwordChangedAt sayəsində)
 *  - bu cihaz üçün yeni sessiya açılır — istifadəçi sistemdən çıxmır
 */
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  // Hazırkı şifrəni yoxlamaq üçün hash lazımdır → "+password"
  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw AppError.notFound("User not found");

  // 401 yox, 400: frontend bunu "sessiya bitib" kimi başa düşüb istifadəçini çıxarmasın
  if (!(await user.comparePassword(currentPassword))) {
    throw AppError.badRequest("Current password is incorrect", {
      code: "WRONG_PASSWORD",
    });
  }

  // Açıq şifrə mənimsədilir — pre("save") hook-u onu hash-ləyir və
  // passwordChangedAt-ı yazır (models/User.js)
  user.password = newPassword;
  await user.save();

  // Bütün köhnə sessiyalar ləğv olunur, bu cihaz üçün yenisi açılır
  await revokeAllSessions(user._id);
  const { accessToken } = await createSession(user, req, res);

  return sendSuccess(res, {
    message: "Password changed successfully",
    data: { accessToken },
  });
}

/**
 * GET /users?search=&role=&isActive=&sort=&page=&limit=  — yalnız admin.
 * search — ad VƏ YA e-poçtda axtarır.
 */
async function listUsers(req, res) {
  const { search, role, isActive, sort } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (role) filter.role = role;
  // isActive boolean-dır (Joi "false" mətnini false-a çevirib). "if (isActive)"
  // yazsaydıq, false dəyəri filtrə düşməzdi — ona görə undefined ilə müqayisə
  if (isActive !== undefined) filter.isActive = isActive;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { email: regex }]; // ad və ya e-poçt uyğun gəlsin
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_FIELDS)
      .sort(parseSort(sort, USER_SORT_FIELDS))
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { users },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

/** GET /users/:userId — yalnız admin. */
async function getUser(req, res) {
  const user = await User.findById(req.params.userId)
    .select(PUBLIC_FIELDS)
    .lean();
  if (!user) throw AppError.notFound("User not found");
  return sendSuccess(res, { data: { user } });
}

/**
 * PATCH /users/:userId — yalnız admin.
 * Body: { role?, isActive? }
 *
 * Rol dəyişikliyi DƏRHAL qüvvəyə minir: protect hər sorğuda rolu bazadan oxuyur.
 */
async function updateUser(req, res) {
  const { userId } = req.params;

  // Admin özünü deaktiv edib və ya adminlikdən çıxarıb sistemi
  // "adminsiz" qoya bilməsin
  if (userId === req.user.id) {
    throw AppError.badRequest("You cannot change your own role or status", {
      code: "SELF_UPDATE",
    });
  }

  const user = await User.findById(userId);
  if (!user) throw AppError.notFound("User not found");

  user.set(req.body);
  await user.save();

  // Deaktiv edilən istifadəçi dərhal bütün cihazlardan çıxarılır
  if (req.body.isActive === false) await revokeAllSessions(user._id);

  return sendSuccess(res, { message: "User updated", data: { user } });
}

module.exports = {
  getMe,
  updateMe,
  changePassword,
  listUsers,
  getUser,
  updateUser,
};
