"use strict";

const express = require("express");
const controller = require("../controllers/user");
const { protect, authorize } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../utils/validators/user");
const { ROLES } = require("../models/User");

const router = express.Router();

router.use(protect);

// "/me" route-ları "/:userId"-dən ƏVVƏL olmalıdır
router.get("/me", controller.getMe);
router.patch("/me", validate(schemas.updateMe), controller.updateMe);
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
