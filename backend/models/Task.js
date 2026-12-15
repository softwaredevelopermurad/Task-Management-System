"use strict";

/**
 * models/Task.js
 * ------------------------------------------------------------
 * Tapşırıq modeli. Index-lər ən çox istifadə olunan filtrlərə görə
 * qurulub — böyük datada belə sorğular sürətli qalır.
 */

const mongoose = require("mongoose");

const TASK_STATUS = Object.freeze({
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  REVIEW: "review",
  DONE: "done",
});

const TASK_PRIORITY = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
});

// Prioritetə görə düzgün sıralama üçün (əlifba sırası: high < low < medium — səhv olardı)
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
    priorityRank: {
      type: Number,
      min: 1,
      max: 4,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: "A task can have at most 10 tags",
      },
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.priorityRank;
        return ret;
      },
    },
  },
);

taskSchema.index({ project: 1, status: 1, updatedAt: -1 });
taskSchema.index({ assignee: 1, status: 1, dueDate: 1 });
taskSchema.index({ project: 1, dueDate: 1 });

taskSchema.pre("validate", function setPriorityRank() {
  this.priorityRank = PRIORITY_RANK[this.priority] ?? PRIORITY_RANK.medium;
});

taskSchema.pre("save", function syncCompletedAt() {
  if (!this.isModified("status")) return;
  this.completedAt =
    this.status === TASK_STATUS.DONE ? (this.completedAt ?? new Date()) : null;
});

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
module.exports.TASK_STATUS = TASK_STATUS;
module.exports.TASK_PRIORITY = TASK_PRIORITY;
