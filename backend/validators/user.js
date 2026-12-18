"use strict";

/**
 * validators/user.js
 * ------------------------------------------------------------
 * /api/v1/users/* endpoint-ləri üçün Joi sxemləri.
 */

const { Joi, objectId, pagination, searchText, password } = require("./common");
const { ROLES } = require("../models/User");

/**
 * PATCH /users/me — { name }
 * Yalnız ad dəyişdirilə bilər. Body-də email, role, isActive göndərilsə,
 * stripUnknown onları silir — istifadəçi özünü admin edə bilməz.
 */
const updateMe = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50),
  }).min(1),
};

/**
 * PATCH /users/me/password — { currentPassword, newPassword }
 * newPassword güclü şifrə qaydalarına uymalı və köhnəsindən FƏRQLİ olmalıdır.
 * .invalid(Joi.ref("currentPassword")) — "currentPassword-un dəyərinə bərabər ola bilməz"
 */
const changePassword = {
  body: Joi.object({
    currentPassword: Joi.string().max(72).required(),
    newPassword: password
      .required()
      .invalid(Joi.ref("currentPassword"))
      .messages({
        "any.invalid":
          "New password must be different from the current password",
      }),
  }),
};

/** URL-də :userId olan admin route-ları */
const userIdParam = {
  params: Joi.object({ userId: objectId.required() }),
};

/** GET /users?page=&limit=&search=&role=&isActive=&sort= — admin */
const listUsers = {
  query: Joi.object({
    ...pagination,
    search: searchText,
    role: Joi.string().valid(...Object.values(ROLES)),
    isActive: Joi.boolean(), // "?isActive=false" → false
    sort: Joi.string().max(100),
  }),
};

/** PATCH /users/:userId — admin: { role?, isActive? } (ən azı biri) */
const adminUpdateUser = {
  params: userIdParam.params,
  body: Joi.object({
    role: Joi.string().valid(...Object.values(ROLES)),
    isActive: Joi.boolean(),
  }).min(1),
};

module.exports = {
  updateMe,
  changePassword,
  userIdParam,
  listUsers,
  adminUpdateUser,
};
