/**
 * models/Task.js
 * ------------------------------------------------------------
 * Tapşırıq modeli ("tasks" kolleksiyası).
 * Hər tapşırıq bir layihəyə (project) aiddir, bir nəfərə təyin oluna bilər
 * (assignee) və statusu, prioriteti, son tarixi, teqləri var.
 *
 * Index-lər ən çox istifadə olunan filtrlərə görə qurulub —
 * böyük datada belə sorğular sürətli qalır.
 */

const mongoose = require("mongoose");

// Tapşırığın mərhələləri (Kanban sütunları kimi)
const TASK_STATUS = Object.freeze({
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  REVIEW: "review",
  DONE: "done",
});

// Prioritet səviyyələri
const TASK_PRIORITY = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
});

// Prioritetə görə düzgün sıralama üçün (əlifba sırası: high < low < medium — səhv olardı).
// Hər tapşırıqda priorityRank rəqəmi saxlanılır və sıralama ona görə aparılır.
const PRIORITY_RANK = Object.freeze({ low: 1, medium: 2, high: 3, urgent: 4 });

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },
    // Tapşırığın aid olduğu layihə (icazələr layihəyə görə yoxlanılır)
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required"],
    },
    status: {
      type: String,
      enum: Object.values(TASK_STATUS),
      default: TASK_STATUS.TODO,
    },
    priority: {
      type: String,
      enum: Object.values(TASK_PRIORITY),
      default: TASK_PRIORITY.MEDIUM,
    },
    // Yalnız sıralama üçün daxili sahə — priority-dən avtomatik hesablanır
    // (aşağıdakı pre("validate") hook). API cavablarında göstərilmir.
    priorityRank: {
      type: Number,
      min: 1,
      max: 4,
    },
    // Tapşırığı icra edən şəxs (null → heç kimə təyin olunmayıb)
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // Tapşırığı yaradan şəxs (silmə icazəsi üçün lazımdır)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Son tarix (null → son tarix yoxdur)
    dueDate: {
      type: Date,
      default: null,
    },
    // Teqlər: kiçik hərflərlə, hər biri maks. 30 simvol, cəmi maks. 10 ədəd
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: "A task can have at most 10 tags",
      },
    },
    // Status "done" olanda avtomatik doldurulur (aşağıdakı pre("save") hook)
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
    toJSON: {
      // API cavabında daxili sahələr göstərilmir
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.priorityRank;
        return ret;
      },
    },
  },
);

// ---------------- Index-lər ----------------
// Layihənin tapşırıqları, statusa görə filtr, son yenilənməyə görə sıralama
taskSchema.index({ project: 1, status: 1, updatedAt: -1 });
// "Mənə təyin olunanlar" (dashboard): assignee + status + son tarix
taskSchema.index({ assignee: 1, status: 1, dueDate: 1 });
// Layihədə gecikmiş / tezliklə bitəcək tapşırıqlar (dueDate üzrə filtr)
taskSchema.index({ project: 1, dueDate: 1 });

/**
 * pre("validate") — yoxlamadan ƏVVƏL priorityRank-ı priority-dən hesablayır.
 * create() və save() zamanı işləyir.
 * Diqqət: updateOne/updateMany bu hook-u işə salmır — ona görə tapşırıq
 * controller-də həmişə task.save() ilə yenilənir.
 */
taskSchema.pre("validate", function setPriorityRank() {
  this.priorityRank = PRIORITY_RANK[this.priority] ?? PRIORITY_RANK.medium;
});

/**
 * pre("save") — status dəyişibsə completedAt sahəsini sinxronlaşdırır:
 *   status → "done"        : completedAt = indiki vaxt (əgər əvvəldən yoxdursa)
 *   status → başqa dəyər   : completedAt = null (tapşırıq yenidən açılıb)
 */
taskSchema.pre("save", function syncCompletedAt() {
  if (!this.isModified("status")) return;
  this.completedAt =
    this.status === TASK_STATUS.DONE ? (this.completedAt ?? new Date()) : null;
});

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
module.exports.TASK_STATUS = TASK_STATUS;
module.exports.TASK_PRIORITY = TASK_PRIORITY;
