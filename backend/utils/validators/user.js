"use strict";

const { Joi, objectId, pagination, searchText, password } = require("./common");
const { ROLES } = require("../../models/User");

const updateMe = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50),
  }).min(1),
};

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

const userIdParam = {
  params: Joi.object({ userId: objectId.required() }),
};

const listUsers = {
  query: Joi.object({
    ...pagination,
    search: searchText,
    role: Joi.string().valid(...Object.values(ROLES)),
    isActive: Joi.boolean(),
    sort: Joi.string().max(100),
  }),
};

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
