"use strict";

/**
 * utils/pagination.js
 * ------------------------------------------------------------
 * Səhifələmə, sıralama və axtarış köməkçiləri. Siyahı qaytaran bütün
 * endpoint-lər (layihələr, tapşırıqlar, şərhlər, istifadəçilər) bunları işlədir.
 *
 * limit maksimum 100-dür (validators/common.js-də) — heç kim bir sorğuda
 * 1 milyon sənəd çəkib serveri "dondura" bilməz.
 */

/**
 * Query-dən səhifələmə parametrlərini hesablayır.
 * page və limit artıq Joi ilə yoxlanıb və rəqəmə çevrilib.
 *
 * skip — neçə sənədi ötürmək lazımdır:
 *   page=1, limit=20 → skip=0   (1–20-ci sənədlər)
 *   page=3, limit=20 → skip=40  (41–60-cı sənədlər)
 *
 * @param {{ page?: number, limit?: number }} query
 * @returns {{ page: number, limit: number, skip: number }}
 */
function getPagination({ page = 1, limit = 20 } = {}) {
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Cavabın "meta" hissəsi üçün səhifələmə məlumatı.
 * Frontend bununla "Növbəti / Əvvəlki" düymələrini və səhifə nömrələrini qurur.
 *
 * Nümunə: page=2, limit=20, total=45 →
 *   { page: 2, limit: 20, total: 45, totalPages: 3, hasNextPage: true, hasPrevPage: true }
 */
function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.ceil(total / limit); // 45 / 20 = 2.25 → 3 səhifə
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

/**
 * "-dueDate,priority" → { dueDate: -1, priorityRank: 1, _id: 1 }
 * Yalnız icazə verilən sahələr qəbul edilir (fieldMap: apiField → dbField).
 * Sonda _id əlavə olunur — eyni dəyərli sətirlərdə səhifələmə sabit qalsın.
 *
 * Qaydalar:
 *  - "-" prefiksi → azalan sıra (-1), prefikssiz və ya "+" → artan sıra (1)
 *  - fieldMap-də olmayan sahələr səssizcə atılır (istənilən sahəyə görə
 *    sıralamaq index-siz ağır sorğu ola bilər, ona görə ağ siyahı işlədilir)
 *  - eyni sahə iki dəfə yazılsa, birincisi götürülür
 *  - heç bir düzgün sahə yoxdursa, defaultSort istifadə olunur
 *
 * Niyə _id? Məs. 30 tapşırığın dueDate-i eynidirsə, MongoDB onları hər
 * sorğuda fərqli sırada qaytara bilər → bir tapşırıq həm 1-ci, həm 2-ci
 * səhifədə görünə, başqası heç görünməyə bilər. _id unikal olduğu üçün
 * sıranı sabitləyir.
 *
 * @param {string|undefined} sortString — query-dən gələn ?sort=...
 * @param {Record<string, string>} fieldMap — API adı → bazadakı sahə adı
 * @param {Record<string, 1|-1>} [defaultSort={ createdAt: -1 }] — ən yenilər əvvəl
 */
function parseSort(sortString, fieldMap, defaultSort = { createdAt: -1 }) {
  const sort = {};

  if (sortString) {
    for (const raw of sortString.split(",")) {
      const token = raw.trim();
      if (!token) continue; // "a,,b" kimi boş hissələri ötür
      const direction = token.startsWith("-") ? -1 : 1;
      // "-dueDate" → "dueDate" → fieldMap-də axtar
      const field = fieldMap[token.replace(/^[-+]/, "")];
      if (field && !(field in sort)) sort[field] = direction;
    }
  }

  // Heç nə seçilməyibsə — default-un KOPYASI (orijinal obyekt dəyişməsin)
  const result = Object.keys(sort).length ? sort : { ...defaultSort };
  if (!("_id" in result)) result._id = 1;
  return result;
}

/**
 * İstifadəçi mətnini regex-də təhlükəsiz istifadə etmək üçün (ReDoS / injection qarşısı).
 * Regex-in xüsusi simvollarını (. * + ? ^ $ { } ( ) | [ ] \) "\" ilə qoruyur.
 *
 * Nümunə: "a.b*" → "a\.b\*" — yəni hərfi "a.b*" mətni axtarılır,
 * "istənilən simvol" və ya "təkrar" mənası daşımır.
 *
 * Qeyd: new RegExp(..., "i") ilə axtarış index-dən tam istifadə edə bilmir;
 * çox böyük kolleksiyalarda MongoDB "text index" daha sürətli olar.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { getPagination, buildPaginationMeta, parseSort, escapeRegex };
