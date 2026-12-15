"use strict";

/**
 * utils/pagination.js
 * ------------------------------------------------------------
 * Səhifələmə, sıralama və axtarış köməkçiləri.
 * limit maksimum 100-dür (validator-da) — heç kim bir sorğuda
 * 1 milyon sənəd çəkib serveri "dondura" bilməz.
 */

function getPagination({ page = 1, limit = 20 } = {}) {
  return { page, limit, skip: (page - 1) * limit };
}

function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.ceil(total / limit);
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
 */
function parseSort(sortString, fieldMap, defaultSort = { createdAt: -1 }) {
  const sort = {};

  if (sortString) {
    for (const raw of sortString.split(",")) {
      const token = raw.trim();
      if (!token) continue;
      const direction = token.startsWith("-") ? -1 : 1;
      const field = fieldMap[token.replace(/^[-+]/, "")];
      if (field && !(field in sort)) sort[field] = direction;
    }
  }

  const result = Object.keys(sort).length ? sort : { ...defaultSort };
  if (!("_id" in result)) result._id = 1;
  return result;
}

/** İstifadəçi mətnini regex-də təhlükəsiz istifadə etmək üçün (ReDoS / injection qarşısı) */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { getPagination, buildPaginationMeta, parseSort, escapeRegex };
