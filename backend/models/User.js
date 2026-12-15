"use strict";

/**
 * models/User.js
 * ------------------------------------------------------------
 * İstifadəçi modeli. Şifrə saxlanmadan əvvəl bcrypt ilə hash-lənir.
 * bcryptjs-in async versiyası event loop-u bloklamır (server donmur).
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const config = require("../config/env");

const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^\S+@\S+\.\S+$/, "Email is invalid"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false, // sorğularda default olaraq GƏLMİR
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.USER,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordChangedAt: Date,
    lastLoginAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.passwordChangedAt;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Şifrə dəyişibsə hash-lə (Mongoose 9: pre hook-larda next() yoxdur, async istifadə olunur)
userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, config.bcryptSaltRounds);

  if (!this.isNew) {
    // 1 san geri: şifrə dəyişəndən dərhal sonra verilən token etibarlı qalsın
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

/** JWT-nin "iat" (saniyə) vaxtından sonra şifrə dəyişibsə true */
userSchema.methods.changedPasswordAfter = function changedPasswordAfter(
  jwtIatSeconds,
) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtIatSeconds;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
module.exports.ROLES = ROLES;
