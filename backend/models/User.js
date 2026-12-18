/**
 * models/User.js
 * ------------------------------------------------------------
 * İstifadəçi modeli ("users" kolleksiyası).
 *
 * Əsas xüsusiyyətlər:
 *  - Şifrə bazaya yazılmazdan əvvəl bcrypt ilə hash-lənir (pre("save") hook).
 *    bcryptjs-in async versiyası event loop-u bloklamır (server donmur).
 *  - password sahəsi sorğularda default olaraq GƏLMİR (select: false).
 *  - JSON-a çevriləndə (API cavabı) password və daxili sahələr silinir.
 *  - İstifadəçilər silinmir, deaktiv edilir (isActive = false).
 *
 * Sistem rolları:
 *   user  — adi istifadəçi
 *   admin — bütün layihələri görür, istifadəçiləri idarə edir
 * (Layihə daxilindəki rollar — owner/manager/member — models/Project.js-dədir.)
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const config = require("../config/env");

// Sistem rolları. Object.freeze — təsadüfən dəyişdirilməsin
const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true, // əvvəl/sondakı boşluqlar silinir
      minlength: 2,
      maxlength: 50,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // bazada unikal index yaradılır — eyni e-poçtla 2 hesab olmaz
      lowercase: true, // "Ali@Mail.com" → "ali@mail.com" (müqayisə düzgün olsun)
      trim: true,
      maxlength: 254, // e-poçt ünvanının standart maksimum uzunluğu
      match: [/^\S+@\S+\.\S+$/, "Email is invalid"], // sadə format yoxlaması
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false, // sorğularda default olaraq GƏLMİR; lazım olsa .select("+password")
    },
    role: {
      type: String,
      enum: Object.values(ROLES), // yalnız "user" və ya "admin"
      default: ROLES.USER,
    },
    isActive: {
      type: Boolean,
      default: true, // false → login edə bilmir, bütün sessiyaları ləğv olunur
    },
    // Şifrənin son dəyişmə vaxtı — bundan ƏVVƏL verilmiş access token-lər
    // etibarsız sayılır (middleware/auth.js-də yoxlanılır)
    passwordChangedAt: Date,
    // Son uğurlu login vaxtı (controllers/auth.js → login yazır)
    lastLoginAt: Date,
  },
  {
    timestamps: true, // createdAt və updatedAt sahələri avtomatik idarə olunur
    toJSON: {
      // res.json(user) çağırılanda işləyir: gizli sahələr cavaba düşmür
      transform(_doc, ret) {
        delete ret.password;
        delete ret.passwordChangedAt;
        delete ret.__v; // Mongoose-un daxili versiya sahəsi
        return ret;
      },
    },
  },
);

/**
 * pre("save") hook — sənəd bazaya yazılmazdan ƏVVƏL işləyir
 * (User.create() və user.save() zamanı).
 *
 * Şifrə dəyişibsə hash-lə (Mongoose 9: pre hook-larda next() yoxdur, async istifadə olunur)
 *
 * Diqqət: updateOne / findOneAndUpdate bu hook-u işə SALMIR —
 * ona görə şifrə həmişə user.save() ilə dəyişdirilməlidir.
 */
userSchema.pre("save", async function hashPassword() {
  // Şifrə dəyişməyibsə (məs. yalnız ad dəyişib) — təkrar hash-ləmə
  if (!this.isModified("password")) return;

  // Açıq şifrəni hash ilə əvəz et. Salt bcrypt tərəfindən avtomatik yaradılır
  this.password = await bcrypt.hash(this.password, config.bcryptSaltRounds);

  // Yeni istifadəçi deyilsə (yəni şifrə DƏYİŞDİRİLİR) — dəyişmə vaxtını yaz
  if (!this.isNew) {
    // 1 san geri: şifrə dəyişəndən dərhal sonra verilən token etibarlı qalsın.
    // (JWT-nin "iat" vaxtı saniyə dəqiqliyindədir; geri çəkməsək, eyni saniyədə
    // verilmiş yeni token "şifrədən əvvəl verilib" kimi rədd oluna bilərdi.)
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

/**
 * Daxil edilən şifrə bazadakı hash ilə üst-üstə düşürmü?
 * Diqqət: istifadəçi .select("+password") ilə yüklənməlidir, yoxsa
 * this.password undefined olar.
 *
 * @param {string} candidate — istifadəçinin daxil etdiyi açıq şifrə
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

/**
 * JWT-nin "iat" (saniyə) vaxtından sonra şifrə dəyişibsə true.
 * Yəni true → bu token köhnədir, qəbul edilməməlidir.
 *
 * Qeyd: hazırda middleware/auth.js bu yoxlamanı öz içində edir (orada istifadəçi
 * .lean() ilə yüklənir və model metodları əlçatan olmur). Bu metod ehtiyat
 * üçün saxlanılıb.
 *
 * @param {number} jwtIatSeconds — token-in yaradılma vaxtı (Unix saniyə)
 */
userSchema.methods.changedPasswordAfter = function changedPasswordAfter(
  jwtIatSeconds,
) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtIatSeconds;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
// Rollar başqa fayllarda da lazımdır: require("../models/User").ROLES
module.exports.ROLES = ROLES;
