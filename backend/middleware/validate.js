"use strict";

/**
 * middleware/validate.js
 * ------------------------------------------------------------
 * Joi sxemi ilə req.params / req.query / req.body yoxlanır.
 *  - Bütün xətalar bir dəfəyə qaytarılır (abortEarly: false)
 *  - Naməlum sahələr atılır (stripUnknown) — məs. body-də "role: admin" göndərib
 *    özünü admin etmək mümkün deyil
 *  - Tiplər çevrilir: "?page=2" → 2, "?overdue=true" → true
 *
 * İstifadə: router.post('/', validate(schemas.createTask), controller.createTask)
 */

const AppError = require("../utils/AppError");

const JOI_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
  convert: true,
  errors: { wrap: { label: false } },
};

const LOCATIONS = ["params", "query", "body"];

function validate(schemas) {
  return (req, _res, next) => {
    const details = [];

    for (const location of LOCATIONS) {
      const schema = schemas[location];
      if (!schema) continue;

      const { value, error } = schema.validate(
        req[location] ?? {},
        JOI_OPTIONS,
      );

      if (error) {
        for (const d of error.details) {
          details.push({
            location,
            field: d.path.join("."),
            message: d.message,
          });
        }
        continue;
      }

      if (location === "query") {
        // Express 5-də req.query yalnız getter-dir, birbaşa mənimsətmək olmur
        Object.defineProperty(req, "query", {
          value,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } else {
        req[location] = value;
      }
    }

    if (details.length) {
      return next(
        AppError.badRequest("Validation failed", {
          code: "VALIDATION_ERROR",
          details,
        }),
      );
    }
    return next();
  };
}

module.exports = validate;
