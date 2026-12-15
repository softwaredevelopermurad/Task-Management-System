"use strict";

/**
 * models/Project.js
 * ------------------------------------------------------------
 * Layihə və onun üzvləri. Hər tapşırıq (Task) bir layihəyə aiddir.
 *
 * Layihə daxili rollar:
 *   owner   — hər şeyi edə bilər, layihəni silə bilər
 *   manager — layihəni redaktə edir, üzv əlavə edir, istənilən tapşırığı idarə edir
 *   member  — tapşırıq yaradır, öz tapşırıqlarını redaktə edir, şərh yazır
 */

const mongoose = require("mongoose");

const PROJECT_ROLES = Object.freeze({
  OWNER: "owner",
  MANAGER: "manager",
  MEMBER: "member",
});

const PROJECT_STATUS = Object.freeze({
  ACTIVE: "active",
  ARCHIVED: "archived",
});

const MAX_MEMBERS = 100;

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: {
      type: String,
      enum: Object.values(PROJECT_ROLES),
      default: PROJECT_ROLES.MEMBER,
    },
    joinedAt: { type: Date, default: Date.now },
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
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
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
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// "Mənim layihələrim" sorğusu üçün əsas index
projectSchema.index({ "members.user": 1, status: 1, updatedAt: -1 });

/** İstifadəçinin bu layihədəki rolunu qaytarır (üzv deyilsə null) */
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
