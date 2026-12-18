/**
 * middleware/sanitize.js
 * ------------------------------------------------------------
 * NoSQL injection və prototype pollution qarşısı.
 * Body-dən "$" ilə başlayan və "." olan açarları silir:
 *
 *   { "email": { "$gt": "" } }  →  { "email": {} }   (Joi sonra bunu rədd edir)
 *
 * Niyə təhlükəlidir?
 *  - NoSQL injection: login-də { email: { "$gt": "" } } göndərilsə və
 *    yoxlanmasa, User.findOne bunu "e-poçtu boş mətndən böyük olan İSTƏNİLƏN
 *    istifadəçi" kimi başa düşər.
 *  - Prototype pollution: "__proto__" açarı ilə bütün obyektlərin
 *    prototipinə xassə yazmaq cəhdi.
 *
 * Qeyd: express-mongo-sanitize paketi Express 5 ilə uyğun deyil
 * (req.query read-only-dir), ona görə öz yüngül versiyamızı yazırıq.
 * Express 5-in default "simple" query parser-i onsuz da iç-içə obyekt yaratmır.
 */

// Obyekt prototipinə çatmaq üçün istifadə oluna bilən təhlükəli açarlar
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
// Rekursiyanın maksimum dərinliyi — çox dərin iç-içə JSON (məs. 10 000
// səviyyə) stack overflow ilə serveri çökertməsin
const MAX_DEPTH = 10;

/**
 * Obyekti rekursiv gəzir və təhlükəli açarları YERİNDƏ (mutasiya ilə) silir.
 * Massivlərin elementləri və obyektlərin dəyərləri də yoxlanılır.
 * Primitiv dəyərlər (string, number...) və null — heç nə etmir.
 */
function clean(value, depth = 0) {
  if (depth > MAX_DEPTH || value === null || typeof value !== "object") return;

  if (Array.isArray(value)) {
    for (const item of value) clean(item, depth + 1);
    return;
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) {
      delete value[key]; // təhlükəli açar — sil
    } else {
      clean(value[key], depth + 1); // təhlükəsiz açar — içinə bax
    }
  }
}

/**
 * Express middleware: req.body-ni təmizləyir.
 * app.js-də express.json()-dan SONRA qoşulur (body artıq obyektə çevrilib).
 * req.params həmişə mətndir, req.query isə Joi ilə yoxlanılır — ona görə
 * burada yalnız body təmizlənir.
 */
function sanitize(req, _res, next) {
  if (req.body && typeof req.body === "object") clean(req.body);
  next();
}

module.exports = sanitize;
