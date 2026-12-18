"use strict";

/**
 * validators/common.js
 * ------------------------------------------------------------
 * Bütün validator-larda təkrar istifadə olunan Joi hissələri.
 * Bir yerdə saxlanılır ki, məs. "id necə görünür" qaydası hər yerdə eyni olsun.
 */

const Joi = require("joi");

/**
 * MongoDB ObjectId: 24 simvolluq hex mətn (məs. "665f1c2a9b3e4d0012ab34cd").
 * Səhv id bazaya getməmiş, burada 400 ilə rədd olunur.
 * {{#label}} — Joi-nin şablonu: sahənin adı ilə əvəz olunur ("taskId must be a valid id").
 */
const objectId = Joi.string().hex().length(24).messages({
  "string.hex": "{{#label}} must be a valid id",
  "string.length": "{{#label}} must be a valid id",
});

/**
 * Səhifələmə parametrləri (query-yə spread ilə əlavə olunur: { ...pagination }).
 *  page  — 1–10 000 (çox böyük skip bazanı yormasın)
 *  limit — 1–100 (bir sorğuda maks. 100 sənəd)
 */
const pagination = {
  page: Joi.number().integer().min(1).max(10_000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
};

/** Axtarış mətni: maks. 100 simvol; boş mətn ("?search=") də qəbul edilir */
const searchText = Joi.string().trim().max(100).allow("");

// bcrypt yalnız ilk 72 BAYTI istifadə edir — daha uzun şifrə səssizcə kəsilməsin.
//
// Şifrə qaydaları:
//  - 8–72 simvol
//  - ən azı bir hərf və bir rəqəm
//  - UTF-8-də 72 baytdan çox olmamalıdır. Simvol ≠ bayt: "ə", "ş" 2 bayt,
//    emoji 4 bayt tutur — 72 simvolluq şifrə 72 baytdan uzun ola bilər.
const password = Joi.string()
  .min(8)
  .max(72)
  .pattern(/[A-Za-z]/, "letter") // ikinci parametr — xəta mesajındakı ad
  .pattern(/\d/, "number")
  .custom((value, helpers) =>
    Buffer.byteLength(value, "utf8") > 72
      ? helpers.error("string.maxBytes")
      : value,
  )
  .messages({
    // "password must contain at least one letter"
    "string.pattern.name": "{{#label}} must contain at least one {{#name}}",
    "string.maxBytes": "{{#label}} is too long",
  });

module.exports = { Joi, objectId, pagination, searchText, password };
