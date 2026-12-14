'use strict';

/**
 * utils/validators/common.js
 * ------------------------------------------------------------
 * Bütün validator-larda təkrar istifadə olunan Joi hissələri.
 */

const Joi = require('joi');

const objectId = Joi.string()
  .hex()
  .length(24)
  .messages({
    'string.hex': '{{#label}} must be a valid id',
    'string.length': '{{#label}} must be a valid id',
  });

const pagination = {
  page: Joi.number().integer().min(1).max(10_000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
};

const searchText = Joi.string().trim().max(100).allow('');

// bcrypt yalnız ilk 72 BAYTI istifadə edir — daha uzun şifrə səssizcə kəsilməsin
const password = Joi.string()
  .min(8)
  .max(72)
  .pattern(/[A-Za-z]/, 'letter')
  .pattern(/\d/, 'number')
  .custom((value, helpers) =>
    Buffer.byteLength(value, 'utf8') > 72 ? helpers.error('string.maxBytes') : value
  )
  .messages({
    'string.pattern.name': '{{#label}} must contain at least one {{#name}}',
    'string.maxBytes': '{{#label}} is too long',
  });

module.exports = { Joi, objectId, pagination, searchText, password };