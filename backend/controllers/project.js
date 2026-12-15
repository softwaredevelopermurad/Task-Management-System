"use strict";

/**
 * controllers/project.js
 * ------------------------------------------------------------
 * GET    /projects                              — mənim layihələrim
 * POST   /projects                              — yeni layihə
 * GET    /projects/:projectId                   — layihə detalları (+üzvlər)
 * PATCH  /projects/:projectId                   — [owner/manager] redaktə, arxivləmə
 * DELETE /projects/:projectId                   — [owner] sil (tapşırıq+şərhlərlə birlikdə)
 * GET    /projects/:projectId/stats             — tapşırıq statistikası
 * POST   /projects/:projectId/members           — [owner/manager] üzv əlavə et
 * PATCH  /projects/:projectId/members/:userId   — [owner] üzvün rolunu dəyiş
 * DELETE /projects/:projectId/members/:userId   — üzvü çıxar / layihədən çıx
 */

const Project = require("../models/Project");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
const User = require("../models/User");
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
  isAdmin,
  MANAGE_ROLES,
} = require("../utils/projectAccess");

const { PROJECT_ROLES } = Project;
const { TASK_STATUS } = Task;

const PROJECT_SORT_FIELDS = {
  name: "name",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
};

const USER_PREVIEW = "name email";

async function populateProject(project) {
  await project.populate([
    { path: "owner", select: USER_PREVIEW },
    { path: "members.user", select: USER_PREVIEW },
  ]);
  return project;
}

async function listProjects(req, res) {
  const { search, status, sort } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  // Admin bütün layihələri görür, digərləri yalnız üzv olduqlarını
  const filter = isAdmin(req.user) ? {} : { "members.user": req.user._id };
  if (status) filter.status = status;
  if (search) filter.name = new RegExp(escapeRegex(search), "i");

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .select("-__v")
      .populate("owner", USER_PREVIEW)
      .sort(parseSort(sort, PROJECT_SORT_FIELDS, { updatedAt: -1 }))
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  // Frontend üçün: hər layihədə mənim rolum
  const data = projects.map((p) => ({
    ...p,
    memberCount: p.members.length,
    myRole: p.members.find((m) => String(m.user) === req.user.id)?.role ?? null,
  }));

  return sendSuccess(res, {
    data: { projects: data },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function createProject(req, res) {
  const project = await Project.create({
    ...req.body,
    owner: req.user._id,
    members: [{ user: req.user._id, role: PROJECT_ROLES.OWNER }],
  });

  await populateProject(project);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Project created",
    data: { project },
  });
}

async function getProject(req, res) {
  const { project, memberRole } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  await populateProject(project);
  return sendSuccess(res, { data: { project, myRole: memberRole } });
}

async function updateProject(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
    {
      roles: MANAGE_ROLES,
    },
  );

  project.set(req.body);
  await project.save();
  await populateProject(project);

  return sendSuccess(res, { message: "Project updated", data: { project } });
}

async function deleteProject(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
    {
      roles: [PROJECT_ROLES.OWNER],
    },
  );

  // Ardıcıllıq vacibdir: əvvəl uşaqlar (şərhlər → tapşırıqlar), sonra layihə.
  // Yarıda kəsilsə belə, layihə hələ mövcud olur və silməni təkrarlamaq olar.
  const taskIds = await Task.distinct("_id", { project: project._id });
  if (taskIds.length) {
    await Comment.deleteMany({ task: { $in: taskIds } });
    await Task.deleteMany({ project: project._id });
  }
  await project.deleteOne();

  return sendSuccess(res, { message: "Project deleted" });
}

async function getProjectStats(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  const now = new Date();

  const [byStatus, byPriority, overdue] = await Promise.all([
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]),
    Task.countDocuments({
      project: project._id,
      status: { $ne: TASK_STATUS.DONE },
      dueDate: { $lt: now },
    }),
  ]);

  const toMap = (rows, keys) =>
    Object.fromEntries(
      keys.map((k) => [k, rows.find((r) => r._id === k)?.count ?? 0]),
    );

  const statusCounts = toMap(byStatus, Object.values(TASK_STATUS));
  const total = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);

  return sendSuccess(res, {
    data: {
      total,
      byStatus: statusCounts,
      byPriority: toMap(byPriority, Object.values(Task.TASK_PRIORITY)),
      overdue,
      completionRate: total
        ? Math.round((statusCounts[TASK_STATUS.DONE] / total) * 100)
        : 0,
    },
  });
}

async function addMember(req, res) {
  const { project, memberRole } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
    {
      roles: MANAGE_ROLES,
    },
  );
  const { email, role } = req.body;

  // Manager yalnız adi üzv əlavə edə bilər, manager təyin etmək owner-in işidir
  if (role === PROJECT_ROLES.MANAGER && memberRole === PROJECT_ROLES.MANAGER) {
    throw AppError.forbidden("Only the project owner can add managers");
  }

  const user = await User.findOne({ email, isActive: true }).select("_id");
  if (!user)
    throw AppError.notFound("No active user found with this email", {
      code: "USER_NOT_FOUND",
    });

  if (project.getMemberRole(user._id)) {
    throw AppError.conflict("User is already a member of this project", {
      code: "ALREADY_MEMBER",
    });
  }

  project.members.push({ user: user._id, role });
  await project.save();
  await populateProject(project);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Member added",
    data: { project },
  });
}

async function updateMemberRole(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
    {
      roles: [PROJECT_ROLES.OWNER],
    },
  );

  const member = project.members.find(
    (m) => String(m.user) === req.params.userId,
  );
  if (!member) throw AppError.notFound("Member not found");
  if (member.role === PROJECT_ROLES.OWNER) {
    throw AppError.badRequest("The owner's role cannot be changed");
  }

  member.role = req.body.role;
  await project.save();
  await populateProject(project);

  return sendSuccess(res, {
    message: "Member role updated",
    data: { project },
  });
}

async function removeMember(req, res) {
  const { project, memberRole } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  const targetId = req.params.userId;
  const isSelf = targetId === req.user.id;

  const target = project.members.find((m) => String(m.user) === targetId);
  if (!target) throw AppError.notFound("Member not found");

  if (target.role === PROJECT_ROLES.OWNER) {
    throw AppError.badRequest(
      "The project owner cannot be removed. Delete the project instead.",
    );
  }

  // Özün çıxa bilərsən; başqasını çıxarmaq üçün owner/manager olmalısan.
  // Manager başqa manager-i çıxara bilməz.
  if (!isSelf) {
    const allowed =
      memberRole === "admin" ||
      memberRole === PROJECT_ROLES.OWNER ||
      (memberRole === PROJECT_ROLES.MANAGER &&
        target.role === PROJECT_ROLES.MEMBER);
    if (!allowed) throw AppError.forbidden();
  }

  project.members = project.members.filter((m) => String(m.user) !== targetId);
  await project.save();

  // Çıxarılan üzvün tapşırıqları "təyin olunmamış" olur
  await Task.updateMany(
    { project: project._id, assignee: targetId },
    { $set: { assignee: null } },
  );

  return sendSuccess(res, {
    message: isSelf ? "You left the project" : "Member removed",
  });
}

module.exports = {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getProjectStats,
  addMember,
  updateMemberRole,
  removeMember,
};
