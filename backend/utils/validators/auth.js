"use strict";

const { Joi, password } = require("./common");

const register = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),
    email: Joi.string().trim().lowercase().email().max(254).required(),
    password: password.required(),
  }),
};

const login = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().max(254).required(),
    password: Joi.string().max(72).required(),
  }),
};

const refresh = {
  body: Joi.object({
    // Brauzer cookie göndərir; mobil tətbiqlər üçün body-də də qəbul edirik
    refreshToken: Joi.string().hex().length(96),
  }),
};

module.exports = { register, login, refresh };
