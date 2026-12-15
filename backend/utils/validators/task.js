"use strict";

const { Joi, objectId, pagination, searchText } = require("./common");
const { TASK_STATUS, TASK_PRIORITY } = require("../../models/Task");

const statusValues = Object.values(TASK_STATUS);
const priorityValues = Object.values(TASK_PRIORITY);

const taskIdParam = {
  params: Joi.object({ taskId: objectId.required() }),
};

const tags = Joi.array()
  .items(Joi.string().trim().lowercase().min(1).max(30))
  .max(10)
  .unique();

const createTask = {
  body: Joi.object({
    project: objectId.required(),
    title: Joi.string().trim().min(1).max(200).required(),
    description: Joi.string().trim().max(5000).allow(""),
    status: Joi.string().valid(...statusValues),
    priority: Joi.string().valid(...priorityValues),
    assignee: objectId.allow(null),
    dueDate: Joi.date().iso().allow(null),
    tags,
  }),
};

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

const listTasks = {
  query: Joi.object({
    ...pagination,
    project: objectId,
    // ?status=todo&status=done  və ya  ?status=todo
    status: Joi.array()
      .items(Joi.string().valid(...statusValues))
      .single(),
    priority: Joi.array()
      .items(Joi.string().valid(...priorityValues))
      .single(),
    // "me" — mənə təyin olunanlar, "unassigned" — heç kimə təyin olunmayanlar
    assignee: Joi.alternatives().try(
      Joi.string().valid("me", "unassigned"),
      objectId,
    ),
    tag: Joi.string().trim().lowercase().max(30),
    search: searchText,
    dueFrom: Joi.date().iso(),
    dueTo: Joi.date()
      .iso()
      .when("dueFrom", {
        is: Joi.exist(),
        then: Joi.date().min(Joi.ref("dueFrom")),
      }),
    overdue: Joi.boolean(),
    sort: Joi.string().max(100),
  }),
};

module.exports = { taskIdParam, createTask, updateTask, listTasks };
