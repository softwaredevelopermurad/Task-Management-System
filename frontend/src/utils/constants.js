/**
 * utils/constants.js
 * ------------------------------------------------------------
 * Backend-dəki dəyərlərlə EYNİ olmalıdır (models/Task.js, models/Project.js).
 */

// Tapşırıq mərhələləri; Kanban sütunlarının sırası da buradan gəlir. value — backend dəyəri, label — ekranda.
export const TASK_STATUSES = [
  { value: "todo", label: "Ediləcək" },
  { value: "in_progress", label: "İcrada" },
  { value: "review", label: "Yoxlamada" },
  { value: "done", label: "Tamamlandı" },
];

// Prioritetlər (aşağıdan yuxarıya).
export const TASK_PRIORITIES = [
  { value: "low", label: "Aşağı" },
  { value: "medium", label: "Orta" },
  { value: "high", label: "Yüksək" },
  { value: "urgent", label: "Təcili" },
];

// Layihə rollarının adları. admin — sistem admini (layihə səhifəsində ayrıca rol kimi görünür).
export const PROJECT_ROLES = {
  owner: "Sahib",
  manager: "Menecer",
  member: "Üzv",
  admin: "Admin",
};

export const PROJECT_STATUSES = [
  { value: "active", label: "Aktiv" },
  { value: "archived", label: "Arxivdə" },
];

// Sıralama variantları. "-" — azalan sıra (məs. "-createdAt" — ən yenilər əvvəl).
export const TASK_SORTS = [
  { value: "-createdAt", label: "Ən yenilər" },
  { value: "dueDate", label: "Son tarix (yaxın)" },
  { value: "-priority", label: "Prioritet (yüksək)" },
  { value: "-updatedAt", label: "Son dəyişən" },
  { value: "title", label: "Ad (A–Z)" },
];

// Layihəni və üzvləri idarə edə bilən rollar.
export const MANAGE_ROLES = ["owner", "manager", "admin"];

// Backend limiti: bir sorğuda maksimum 100
export const BOARD_LIMIT = 100;

// Massivi { value: label } obyektinə çevirir: STATUS_LABEL.todo → "Ediləcək".
const toMap = (list) => Object.fromEntries(list.map((i) => [i.value, i.label]));
export const STATUS_LABEL = toMap(TASK_STATUSES);
export const PRIORITY_LABEL = toMap(TASK_PRIORITIES);

// Yuxarı hədd (72) qayda kimi yoxlanılmır — onu input-lardakı maxLength={72} təmin edir.
/** Şifrə qaydaları — backend ilə eynidir: 8–72 simvol, ən azı bir hərf və bir rəqəm */
export const PASSWORD_RULES = [
  { id: "length", label: "Ən azı 8 simvol", test: (p) => p.length >= 8 },
  // [A-Za-z] — yalnız latın hərfləri: "ə", "ş" kimi hərflər bu qaydanı ödəmir.
  { id: "letter", label: "Ən azı bir hərf", test: (p) => /[A-Za-z]/.test(p) },
  { id: "digit", label: "Ən azı bir rəqəm", test: (p) => /\d/.test(p) },
];

/* ------------------------------------------------------------
 * Tailwind rəng klassları.
 * Klasslar TAM yazılmalıdır: Tailwind `text-${x}` kimi dinamik adları tanımır.
 * ------------------------------------------------------------ */

/** Tapşırıq mərhələləri — tətbiqin əsas rəng dili */
export const STATUS_STYLES = {
  todo: {
    // dot — nöqtə və zolaq fonu, text — mətn rəngi, soft — açıq fon,
    // over — kart sürüşdürülərkən sütunun görünüşü, line — before: psevdo-elementinin rəngi.
    // st-todo, st-progress və s. — CSS temasında təyin olunmuş xüsusi rənglər.
    dot: "bg-st-todo",
    text: "text-st-todo",
    soft: "bg-st-todo-soft",
    over: "border-st-todo bg-st-todo-soft",
    line: "before:bg-st-todo",
  },
  in_progress: {
    dot: "bg-st-progress",
    text: "text-st-progress",
    soft: "bg-st-progress-soft",
    over: "border-st-progress bg-st-progress-soft",
    line: "before:bg-st-progress",
  },
  review: {
    dot: "bg-st-review",
    text: "text-st-review",
    soft: "bg-st-review-soft",
    over: "border-st-review bg-st-review-soft",
    line: "before:bg-st-review",
  },
  done: {
    dot: "bg-st-done",
    text: "text-st-done",
    soft: "bg-st-done-soft",
    over: "border-st-done bg-st-done-soft",
    line: "before:bg-st-done",
  },
};

// Naməlum status gəlsə "todo" üslubu qaytarılır — UI pozulmasın.
export const statusStyle = (status) =>
  STATUS_STYLES[status] ?? STATUS_STYLES.todo;

/**
 * Prioritet — "siqnal zolaqları" (1–4). Rəng yalnız yüksək səviyyələrdə:
 * hər kartda rəngli nişan olanda heç biri diqqət çəkmir.
 */
export const PRIORITY_STYLES = {
  low: { level: 1, color: "text-ink-3" },
  medium: { level: 2, color: "text-ink-2" },
  high: { level: 3, color: "text-warning" },
  urgent: { level: 4, color: "text-danger" },
  // critical — TASK_PRIORITIES-də yoxdur, ehtiyat üçün saxlanılıb.
  critical: { level: 4, color: "text-danger" },
};

// Naməlum prioritet "medium" kimi göstərilir.
export const priorityStyle = (priority) =>
  PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.medium;

/** Layihə rolları */
export const ROLE_STYLES = {
  owner: "bg-accent-soft text-accent-ink",
  admin: "bg-ink text-surface",
  manager: "bg-st-progress-soft text-st-progress",
  member: "bg-surface-3 text-ink-2",
};

/** Son tarix (utils/format.js → describeDue().tone) */
export const DUE_TONE_STYLES = {
  // describeDue() hazırda danger, warning, normal və muted qaytarır; qalanları ehtiyat üçündür.
  danger: "text-danger",
  warning: "text-warning",
  success: "text-success",
  normal: "text-ink-2",
  default: "text-ink-2",
  info: "text-ink-2",
  muted: "text-ink-3",
};
