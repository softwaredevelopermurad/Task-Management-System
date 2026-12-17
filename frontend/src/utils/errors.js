/**
 * utils/errors.js
 * ------------------------------------------------------------
 * RTK Query xətalarını istifadəçinin başa düşəcəyi mətnə çevirir.
 * Backend formatı: { success:false, error:{ code, message, details:[{field, message}] } }
 */

const CODE_MESSAGES = {
  INVALID_CREDENTIALS: "E-poçt və ya şifrə yanlışdır.",
  EMAIL_TAKEN: "Bu e-poçt artıq qeydiyyatdan keçib.",
  ACCOUNT_DISABLED: "Hesabınız deaktiv edilib.",
  WRONG_PASSWORD: "Hazırkı şifrə yanlışdır.",
  RATE_LIMITED: "Çox sayda cəhd. Bir az sonra yenidən yoxlayın.",
  DB_UNAVAILABLE:
    "Server müvəqqəti əlçatmazdır. Bir az sonra yenidən yoxlayın.",
  USER_NOT_FOUND: "Bu e-poçtla aktiv istifadəçi tapılmadı.",
  ALREADY_MEMBER: "Bu istifadəçi artıq layihənin üzvüdür.",
  PROJECT_ARCHIVED:
    "Layihə arxivdədir. Dəyişiklik üçün əvvəlcə arxivdən çıxarın.",
  INVALID_ASSIGNEE: "İcraçı layihənin üzvü olmalıdır.",
  FORBIDDEN: "Bu əməliyyat üçün icazəniz yoxdur.",
  NOT_FOUND: "Məlumat tapılmadı.",
};

export function getErrorMessage(
  error,
  fallback = "Xəta baş verdi. Yenidən cəhd edin.",
) {
  if (!error) return "";
  if (error.status === "FETCH_ERROR")
    return "Serverə qoşulmaq olmadı. İnternet və ya backend-i yoxlayın.";
  if (error.status === "TIMEOUT_ERROR")
    return "Server vaxtında cavab vermədi. Yenidən cəhd edin.";
  if (error.status === "PARSING_ERROR")
    return "Serverdən gözlənilməz cavab gəldi.";

  const apiError = error.data?.error;
  if (apiError?.code && CODE_MESSAGES[apiError.code])
    return CODE_MESSAGES[apiError.code];
  return apiError?.message || error.message || fallback;
}

/** Validasiya xətaları: { email: 'email must be a valid email', ... } */
export function getFieldErrors(error) {
  const details = error?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}
