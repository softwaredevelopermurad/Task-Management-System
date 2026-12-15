"use strict";

const express = require("express");
const controller = require("../controllers/auth");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../utils/validators/auth");

const router = express.Router();

router.post(
  "/register",
  authLimiter,
  validate(schemas.register),
  controller.register,
);
router.post("/login", authLimiter, validate(schemas.login), controller.login);
router.post("/refresh", validate(schemas.refresh), controller.refresh);
router.post("/logout", controller.logout);
router.post("/logout-all", protect, controller.logoutAll);

module.exports = router;
