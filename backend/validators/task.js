"use strict";

/**
 * validators/task.js
 * ------------------------------------------------------------
 * /api/v1/tasks/* endpoint-ləri üçün Joi sxemləri.
 * Status və prioritet dəyərləri modeldən götürülür — model dəyişsə,
 * validator da avtomatik uyğunlaşır.
 */

const { Joi, objectId, pagination, searchText } = require("./common");
const { TASK_STATUS, TASK_PRIORITY } = require("../models/Task");

const statusValues = Object.values(TASK_STATUS); // ["todo", "in_progress", "review", "done"]
const priorityValues = Object.values(TASK_PRIORITY); // ["low", "medium", "high", "urgent"]

/** URL-də yalnız :taskId olan route-lar */
const taskIdParam = {
  params: Joi.object({ taskId: objectId.required() }),
};

// Teqlər: maks. 10 ədəd, hər biri 1–30 simvol, kiçik hərflə, təkrarsız (.unique())
const tags = Joi.array()
  .items(Joi.string().trim().lowercase().min(1).max(30))
  .max(10)
  .unique();

/**
 * POST /tasks
 * project və title mütləqdir, qalanları istəyə bağlıdır.
 * assignee: null — heç kimə təyin etmə; dueDate: null — son tarix yoxdur.
 * createdBy burada YOXDUR — controller onu req.user-dən götürür.
 */
const createTask = {
  body: Joi.object({
    project: objectId.required(),
    title: Joi.string().trim().min(1).max(200).required(),
    description: Joi.string().trim().max(5000).allow(""),
    status: Joi.string().valid(...statusValues),
    priority: Joi.string().valid(...priorityValues),
    assignee: objectId.allow(null),
    dueDate: Joi.date().iso().allow(null), // ISO format: "2026-12-31" və ya "2026-12-31T18:00:00Z"
    tags,
  }),
};

/**
 * PATCH /tasks/:taskId — dəyişdirilən sahələr (ən azı biri, .min(1)).
 * project sahəsi yoxdur: tapşırığı başqa layihəyə köçürmək olmur.
 */
const updateTask = {
  params: taskIdParam.params,
  body: Joi.object({
    title: Joi.string().trim().min(1).max(200),
    description: Joi.string().trim().max(5000).allow(""),
    status: Joi.string().valid(...statusValues),
    priority: Joi.string().valid(...priorityValues),
    assignee: objectId.allow(null),
    dueDate: Joi.date().iso().allow(null),
    tags,
  }).min(1),
};

/**
 * GET /tasks — filtr parametrləri (controllers/task.js → buildTaskFilter).
 * Joi dəyərləri çevirir: "?overdue=true" → true, "?dueFrom=2026-01-01" → Date.
 */
const listTasks = {
  query: Joi.object({
    ...pagination,
    project: objectId,
    // ?status=todo&status=done  və ya  ?status=todo
    // .single() — tək dəyər gəlsə də massivə çevrilir: "todo" → ["todo"]
    status: Joi.array()
      .items(Joi.string().valid(...statusValues))
      .single(),
    priority: Joi.array()
      .items(Joi.string().valid(...priorityValues))
      .single(),
    // "me" — mənə təyin olunanlar, "unassigned" — heç kimə təyin olunmayanlar
    // və ya konkret istifadəçinin id-si
    assignee: Joi.alternatives().try(
      Joi.string().valid("me", "unassigned"),
      objectId,
    ),
    tag: Joi.string().trim().lowercase().max(30),
    search: searchText,
    dueFrom: Joi.date().iso(),
    // dueFrom verilibsə, dueTo ondan əvvəl ola bilməz
    dueTo: Joi.date()
      .iso()
      .when("dueFrom", {
        is: Joi.exist(),
        then: Joi.date().min(Joi.ref("dueFrom")),
      }),
    overdue: Joi.boolean(),
    sort: Joi.string().max(100), // məs. "-priority,dueDate"
  }),
};

module.exports = { taskIdParam, createTask, updateTask, listTasks };
