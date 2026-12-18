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
 *
 * Sxemlər validators/ qovluğundadır və bu formadadır:
 *   { params?: Joi.object(...), query?: Joi.object(...), body?: Joi.object(...) }
 *
 * Xəta olsa cavab (400):
 *   { success: false, error: { code: "VALIDATION_ERROR", message: "Validation failed",
 *     details: [{ location: "body", field: "title", message: "title is required" }] } }
 */

const AppError = require("../utils/AppError");

// Joi parametrləri (bütün yoxlamalar üçün eyni)
const JOI_OPTIONS = {
  abortEarly: false, // ilk xətada dayanma — hamısını topla
  stripUnknown: true, // sxemdə olmayan sahələri sil
  convert: true, // tipləri çevir ("2" → 2, "true" → true, trim, lowercase...)
  errors: { wrap: { label: false } }, // mesajlarda sahə adı dırnaqsız: title is required
};

// Yoxlama ardıcıllığı
const LOCATIONS = ["params", "query", "body"];

/**
 * Middleware factory: sxemləri alır, Express middleware-i qaytarır.
 *
 * Uğurlu yoxlamadan sonra req.params / req.query / req.body Joi-nin
 * TƏMİZLƏNMİŞ və ÇEVRİLMİŞ dəyərləri ilə əvəz olunur — controller-lər
 * artıq "təmiz" məlumatla işləyir (məs. req.query.page rəqəmdir, mətn deyil).
 *
 * @param {{ params?: import("joi").Schema, query?: import("joi").Schema, body?: import("joi").Schema }} schemas
 */
function validate(schemas) {
  return (req, _res, next) => {
    const details = []; // bütün yerlərdən toplanan xətalar

    for (const location of LOCATIONS) {
      const schema = schemas[location];
      if (!schema) continue; // bu yer üçün sxem yoxdur — keç

      // req.body boş sorğuda undefined ola bilər → {} ilə yoxlayırıq
      const { value, error } = schema.validate(
        req[location] ?? {},
        JOI_OPTIONS,
      );

      if (error) {
        // Hər xətanı vahid formata sal: harada, hansı sahə, nə səhvdir
        for (const d of error.details) {
          details.push({
            location,
            field: d.path.join("."), // ["tags", 0] → "tags.0"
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

    // Ən azı bir xəta varsa — 400, controller işə düşmür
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
