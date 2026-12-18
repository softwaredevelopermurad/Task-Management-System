"use strict";

/**
 * utils/apiResponse.js
 * ------------------------------------------------------------
 * Bütün uğurlu cavablar eyni formatda olsun — frontend üçün rahatdır:
 *
 *   { success: true, message?, data?, meta? }
 *
 * Xəta cavabları (middleware/errorHandler.js):
 *   { success: false, error: { code, message, details?, requestId } }
 *
 * Frontend həmişə əvvəlcə `success`-ə baxır, sonra data-nı və ya error-u oxuyur.
 */

/**
 * Uğurlu JSON cavab göndərir.
 *
 * @param {import("express").Response} res
 * @param {object}  [options]
 * @param {number}  [options.statusCode=200] — 200 OK, 201 Created və s.
 * @param {string}  [options.message] — istifadəçiyə göstərilə bilən qısa mesaj
 * @param {*}       [options.data]    — əsas məlumat ({ task }, { projects } ...)
 * @param {object}  [options.meta]    — əlavə məlumat (məs. səhifələmə: page, total...)
 *
 * Nümunə:
 *   sendSuccess(res, { statusCode: 201, message: "Task created", data: { task } });
 *   → 201 { success: true, message: "Task created", data: { task: {...} } }
 *
 * Boş sahələr cavaba əlavə olunmur (message yoxdursa, JSON-da "message" açarı olmur).
 */
function sendSuccess(res, { statusCode = 200, message, data, meta } = {}) {
  const body = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  if (meta !== undefined) body.meta = meta;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess };
