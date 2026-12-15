"use strict";

/**
 * controllers/task.js
 * ------------------------------------------------------------
 * GET    /tasks            — filtr, axtarış, sıralama, səhifələmə ilə siyahı
 * POST   /tasks            — yeni tapşırıq (body.project vacibdir)
 * GET    /tasks/:taskId    — bir tapşırıq
 * PATCH  /tasks/:taskId    — yenilə (status, assignee, ...)
 * DELETE /tasks/:taskId    — sil (şərhləri ilə birlikdə)
 *
 * İcazələr:
 *   owner/manager/admin — istənilən tapşırığı redaktə edir və silir
 *   member              — yalnız özünün yaratdığı və ya özünə təyin olunanı
 */

const Task = require("../models/Task");
const Comment = require("../models/Comment");
const AppError = require("../utils/AppError");
const { sendSuccess } = require("../utils/apiResponse");
const {
  getPagination,
  buildPaginationMeta,
  parseSort,
  escapeRegex,
} = require("../utils/pagination");
const {
  getProjectWithAccess,
  getTaskWithAccess,
  getUserProjectIds,
  canManage,
  assertProjectActive,
  isAdmin,
} = require("../utils/projectAccess");

const { TASK_STATUS } = Task;

const TASK_SORT_FIELDS = {
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  dueDate: "dueDate",
  priority: "priorityRank",
  title: "title",
  status: "status",
};

const POPULATE = [
  { path: "assignee", select: "name email" },
  { path: "createdBy", select: "name email" },
  { path: "project", select: "name status" },
];

function assertAssigneeIsMember(project, assigneeId) {
  if (assigneeId && !project.getMemberRole(assigneeId)) {
    throw AppError.badRequest("Assignee must be a member of the project", {
      code: "INVALID_ASSIGNEE",
    });
  }
}

function canEditTask(task, memberRole, userId) {
  if (canManage(memberRole)) return true;
  return String(task.createdBy) === userId || String(task.assignee) === userId;
}

async function buildTaskFilter(query, user) {
  const filter = {};

  // 1) Hansı layihələr? Yalnız istifadəçinin girişi olanlar.
  if (query.project) {
    await getProjectWithAccess(query.project, user); // üzv deyilsə 404
    filter.project = query.project;
  } else if (!isAdmin(user)) {
    filter.project = { $in: await getUserProjectIds(user._id) };
  }

  // 2) Digər filtrlər
  if (query.status?.length) filter.status = { $in: query.status };
  if (query.priority?.length) filter.priority = { $in: query.priority };
  if (query.tag) filter.tags = query.tag;

  if (query.assignee === "me") filter.assignee = user._id;
  else if (query.assignee === "unassigned") filter.assignee = null;
  else if (query.assignee) filter.assignee = query.assignee;

  if (query.search) filter.title = new RegExp(escapeRegex(query.search), "i");

  if (query.dueFrom || query.dueTo) {
    filter.dueDate = {};
    if (query.dueFrom) filter.dueDate.$gte = query.dueFrom;
    if (query.dueTo) filter.dueDate.$lte = query.dueTo;
  }

  if (query.overdue === true) {
    filter.dueDate = { ...filter.dueDate, $lt: new Date() };
    filter.status = query.status?.length
      ? { $in: query.status.filter((s) => s !== TASK_STATUS.DONE) }
      : { $ne: TASK_STATUS.DONE };
  }

  return filter;
}

async function listTasks(req, res) {
  const filter = await buildTaskFilter(req.query, req.user);
  const { page, limit, skip } = getPagination(req.query);

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .select("-__v -priorityRank")
      .populate(POPULATE)
      .sort(parseSort(req.query.sort, TASK_SORT_FIELDS))
      .skip(skip)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { tasks },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function createTask(req, res) {
  const { project } = await getProjectWithAccess(req.body.project, req.user);
  assertProjectActive(project);
  assertAssigneeIsMember(project, req.body.assignee);

  const task = await Task.create({ ...req.body, createdBy: req.user._id });
  await task.populate(POPULATE);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Task created",
    data: { task },
  });
}

async function getTask(req, res) {
  const { task, memberRole } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );

  // İcazələr populate-dən ƏVVƏL hesablanır (createdBy/assignee hələ id-dir)
  const permissions = {
    canEdit: canEditTask(task, memberRole, req.user.id),
    canDelete: canManage(memberRole) || String(task.createdBy) === req.user.id,
  };

  await task.populate(POPULATE);
  return sendSuccess(res, { data: { task, permissions, myRole: memberRole } });
}

async function updateTask(req, res) {
  const { task, project, memberRole } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );

  if (!canEditTask(task, memberRole, req.user.id)) {
    throw AppError.forbidden(
      "You can only edit tasks you created or that are assigned to you",
    );
  }
  assertProjectActive(project);
  if ("assignee" in req.body)
    assertAssigneeIsMember(project, req.body.assignee);

  task.set(req.body);
  await task.save();
  await task.populate(POPULATE);

  return sendSuccess(res, { message: "Task updated", data: { task } });
}

async function deleteTask(req, res) {
  const { task, memberRole } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );

  if (!canManage(memberRole) && String(task.createdBy) !== req.user.id) {
    throw AppError.forbidden(
      "Only the task creator or project managers can delete this task",
    );
  }

  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();

  return sendSuccess(res, { message: "Task deleted" });
}

module.exports = { listTasks, createTask, getTask, updateTask, deleteTask };
