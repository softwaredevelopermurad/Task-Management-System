"use strict";

/**
 * routers/auth.js
 * ------------------------------------------------------------
 * /api/v1/auth/* route-ları.
 *
 * Route tərifinin oxunuşu — middleware-lər soldan sağa, ardıcıl işləyir:
 *   router.post(URL, middleware1, middleware2, ..., controller)
 * Hər biri ya next() çağırıb sonrakına ötürür, ya da xəta atıb zənciri dayandırır.
 *
 *   POST /register    authLimiter → validate → register
 *   POST /login       authLimiter → validate → login
 *   POST /refresh     validate → refresh
 *   POST /logout      logout
 *   POST /logout-all  protect → logoutAll
 */

const express = require("express");
const controller = require("../controllers/auth");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/auth");

const router = express.Router();

// Qeydiyyat: brute-force/spam qarşısı üçün sərt limit (authLimiter)
router.post(
  "/register",
  authLimiter,
  validate(schemas.register),
  controller.register,
);
// Giriş: şifrə təxmin etmə hücumlarına qarşı authLimiter
router.post("/login", authLimiter, validate(schemas.login), controller.login);
// Refresh: authLimiter YOXDUR — normal istifadədə hər 15 dəqiqədən bir çağırılır
// (ümumi apiLimiter yenə də işləyir). protect da yoxdur: access token artıq bitib.
router.post("/refresh", validate(schemas.refresh), controller.refresh);
// Logout: protect yoxdur — access token bitmiş olsa da çıxmaq mümkün olsun
router.post("/logout", controller.logout);
// Bütün cihazlardan çıxış: kim olduğumuzu bilmək üçün protect lazımdır
router.post("/logout-all", protect, controller.logoutAll);

module.exports = router;
