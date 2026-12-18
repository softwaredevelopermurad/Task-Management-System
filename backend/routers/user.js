"use strict";

/**
 * routers/user.js
 * ------------------------------------------------------------
 * /api/v1/users/* route-ları.
 *
 *   GET    /me            protect → getMe
 *   PATCH  /me            protect → validate → updateMe
 *   PATCH  /me/password   protect → authLimiter → validate → changePassword
 *   GET    /              protect → authorize(admin) → validate → listUsers
 *   GET    /:userId       protect → authorize(admin) → validate → getUser
 *   PATCH  /:userId       protect → authorize(admin) → validate → updateUser
 */

const express = require("express");
const controller = require("../controllers/user");
const { protect, authorize } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/user");
const { ROLES } = require("../models/User");

const router = express.Router();

// Bu router-dəki BÜTÜN route-lar üçün giriş tələb olunur
router.use(protect);

// "/me" route-ları "/:userId"-dən ƏVVƏL olmalıdır.
// Express route-ları yazılış sırası ilə yoxlayır: "/:userId" əvvəl olsaydı,
// GET /users/me sorğusunda "me" sözü userId kimi tutulardı.
router.get("/me", controller.getMe);
router.patch("/me", validate(schemas.updateMe), controller.updateMe);
// Şifrə dəyişmə: hazırkı şifrəni təxmin etmək cəhdlərinə qarşı authLimiter
router.patch(
  "/me/password",
  authLimiter,
  validate(schemas.changePassword),
  controller.changePassword,
);

// Yalnız admin
router.get(
  "/",
  authorize(ROLES.ADMIN),
  validate(schemas.listUsers),
  controller.listUsers,
);
router.get(
  "/:userId",
  authorize(ROLES.ADMIN),
  validate(schemas.userIdParam),
  controller.getUser,
);
router.patch(
  "/:userId",
  authorize(ROLES.ADMIN),
  validate(schemas.adminUpdateUser),
  controller.updateUser,
);

module.exports = router;
