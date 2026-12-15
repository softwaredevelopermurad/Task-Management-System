"use strict";

/**
 * utils/apiResponse.js
 * ------------------------------------------------------------
 * Bütün uğurlu cavablar eyni formatda olsun — frontend üçün rahatdır:
 *
 *   { success: true, message?, data?, meta? }
 *
 * Xəta cavabları (errorHandler):
 *   { success: false, error: { code, message, details?, requestId } }
 */

function sendSuccess(res, { statusCode = 200, message, data, meta } = {}) {
  const body = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  if (meta !== undefined) body.meta = meta;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess };
