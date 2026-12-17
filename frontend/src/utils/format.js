/**
 * utils/format.js — tarix və mətn köməkçiləri
 *
 * Qeyd: Ay adlarını özümüz yazırıq — bəzi brauzerlərdə Intl-in "az-AZ" məlumatı
 * natamamdır və tarix "2026 M12 24" kimi görünür.
 */

const MONTHS = [
  "yan",
  "fev",
  "mar",
  "apr",
  "may",
  "iyn",
  "iyl",
  "avq",
  "sen",
  "okt",
  "noy",
  "dek",
];
const pad = (n) => String(n).padStart(2, "0");

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 24 dek 2026 (cari ildirsə: 24 dek) */
export function formatDate(value, { withYear } = {}) {
  const d = toDate(value);
  if (!d) return "—";
  const showYear = withYear ?? d.getFullYear() !== new Date().getFullYear();
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${showYear ? ` ${d.getFullYear()}` : ""}`;
}

/** 24 dek, 14:30 */
export function formatDateTime(value) {
  const d = toDate(value);
  if (!d) return "—";
  return `${formatDate(d)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Son tarix üçün oxunaqlı mətn və vəziyyət */
export function describeDue(dueDate, status) {
  const d = toDate(dueDate);
  if (!d) return null;
  if (status === "done") return { text: formatDate(d), tone: "muted" };

  const days = Math.round((startOfDay(d) - startOfDay(new Date())) / DAY_MS);
  if (d < new Date() && days < 0)
    return { text: `${Math.abs(days)} gün gecikir`, tone: "danger" };
  if (days === 0) return { text: "Bu gün", tone: "warning" };
  if (days === 1) return { text: "Sabah", tone: "warning" };
  if (days <= 7) return { text: `${days} gün qalıb`, tone: "normal" };
  return { text: formatDate(d), tone: "muted" };
}

/** <input type="date"> dəyəri (YYYY-MM-DD) — yerli vaxtla */
export function toDateInputValue(value) {
  const d = toDate(value);
  if (!d) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-31" → seçilmiş günün SONU (yerli vaxtla), ISO formatında.
 *  Belə olmasa, tapşırıq UTC gecə yarısı (Bakıda səhər 04:00) "gecikmiş" sayılardı. */
export function fromDateInputValue(value) {
  if (!value) return null;
  const d = new Date(`${value}T23:59:59`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function initials(name = "") {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?"
  );
}

/** "dizayn, Backend ,  api" → ["dizayn", "backend", "api"] */
export function parseTags(text) {
  return [
    ...new Set(
      text
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  ].slice(0, 10);
}
