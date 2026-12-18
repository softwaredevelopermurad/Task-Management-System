/**
 * models/Project.js
 * ------------------------------------------------------------
 * Layihə və onun üzvləri ("projects" kolleksiyası).
 * Hər tapşırıq (Task) bir layihəyə aiddir.
 *
 * Üzvlər ayrıca kolleksiyada yox, layihənin içində massiv kimi saxlanılır
 * (embedded documents): layihəni oxuyanda üzvlər də dərhal gəlir, əlavə
 * sorğu lazım olmur. Üzv sayı məhduddur (MAX_MEMBERS), ona görə sənəd şişmir.
 *
 * Layihə daxili rollar:
 *   owner   — hər şeyi edə bilər, layihəni silə bilər
 *   manager — layihəni redaktə edir, üzv əlavə edir, istənilən tapşırığı idarə edir
 *   member  — tapşırıq yaradır, öz tapşırıqlarını redaktə edir, şərh yazır
 */

const mongoose = require("mongoose");

// Layihə daxilindəki rollar
const PROJECT_ROLES = Object.freeze({
  OWNER: "owner",
  MANAGER: "manager",
  MEMBER: "member",
});

// Layihənin vəziyyəti: arxivləşmiş layihədə dəyişiklik etmək olmur
// (utils/projectAccess.js → assertProjectActive)
const PROJECT_STATUS = Object.freeze({
  ACTIVE: "active",
  ARCHIVED: "archived",
});

// Bir layihədə maksimum üzv sayı (sənəd həddən artıq böyüməsin)
const MAX_MEMBERS = 100;

/**
 * Üzvün alt-sxemi: { user, role, joinedAt }
 * _id: false — massivdəki hər üzvə ayrıca _id verilmir (lazım deyil,
 * üzv user sahəsi ilə tanınır).
 */
const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: {
      type: String,
      enum: Object.values(PROJECT_ROLES),
      default: PROJECT_ROLES.MEMBER,
    },
    joinedAt: { type: Date, default: Date.now }, // layihəyə qoşulma vaxtı
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    // Layihəni yaradan istifadəçi. index: true — "bu istifadəçinin
    // layihələri" sorğusu sürətli olsun
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // populate("owner") ilə User sənədi gətirilə bilər
      required: true,
      index: true,
    },
    // Üzvlər siyahısı (owner da burada "owner" rolu ilə saxlanılır)
    members: {
      type: [memberSchema],
      validate: {
        validator: (members) => members.length <= MAX_MEMBERS,
        message: `A project can have at most ${MAX_MEMBERS} members`,
      },
    },
    status: {
      type: String,
      enum: Object.values(PROJECT_STATUS),
      default: PROJECT_STATUS.ACTIVE,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// "Mənim layihələrim" sorğusu üçün əsas index:
//   Project.find({ "members.user": userId, status }).sort({ updatedAt: -1 })
// members massiv olduğu üçün bu "multikey index"-dir — massivdəki hər
// user üçün ayrıca index qeydi yaradılır.
projectSchema.index({ "members.user": 1, status: 1, updatedAt: -1 });

/**
 * İstifadəçinin bu layihədəki rolunu qaytarır (üzv deyilsə null).
 *
 * m.user?._id ?? m.user — members.user populate edilibsə (User obyekti),
 * onun _id-si götürülür; edilməyibsə, m.user özü ObjectId-dir. Hər iki
 * halda String()-ə çevirib müqayisə edirik (ObjectId-ləri === ilə müqayisə
 * etmək olmaz — onlar obyektdir).
 *
 * @param {string|import("mongoose").Types.ObjectId} userId
 * @returns {"owner"|"manager"|"member"|null}
 */
projectSchema.methods.getMemberRole = function getMemberRole(userId) {
  const target = String(userId);
  const member = this.members.find(
    (m) => String(m.user?._id ?? m.user) === target,
  );
  return member ? member.role : null;
};

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;
module.exports.PROJECT_ROLES = PROJECT_ROLES;
module.exports.PROJECT_STATUS = PROJECT_STATUS;
