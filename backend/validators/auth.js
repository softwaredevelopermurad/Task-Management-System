"use strict";

/**
 * validators/auth.js
 * ------------------------------------------------------------
 * /api/v1/auth/* endpoint-ləri üçün Joi sxemləri.
 * middleware/validate.js bu sxemlərlə req.body-ni yoxlayır.
 * Sxemdə olmayan sahələr (məs. "role") avtomatik silinir.
 */

const { Joi, password } = require("./common");

/** POST /auth/register — { name, email, password } */
const register = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),
    // trim + lowercase — " Ali@Mail.com " → "ali@mail.com"
    email: Joi.string().trim().lowercase().email().max(254).required(),
    password: password.required(), // güclü şifrə qaydaları (common.js)
  }),
};

/**
 * POST /auth/login — { email, password }
 * Şifrə üçün YALNIZ uzunluq yoxlanılır, mürəkkəblik qaydaları yox:
 * qaydalar sonradan dəyişsə, köhnə şifrəli istifadəçilər yenə daxil ola bilsin.
 * max(72) — bcrypt limiti; həm də nəhəng mətnlə bcrypt-i yormaq olmasın.
 */
const login = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().max(254).required(),
    password: Joi.string().max(72).required(),
  }),
};

/** POST /auth/refresh — body.refreshToken istəyə bağlıdır */
const refresh = {
  body: Joi.object({
    // Brauzer cookie göndərir; mobil tətbiqlər üçün body-də də qəbul edirik
    // Format: 96 hex simvol (utils/token.js → generateRefreshToken)
    refreshToken: Joi.string().hex().length(96),
  }),
};

module.exports = { register, login, refresh };
