"use strict";

/**
 * utils/projectAccess.js
 * ------------------------------------------------------------
 * İcazə yoxlaması bir yerdə. Bütün controller-lər bunu istifadə edir,
 * beləliklə "kim nəyi görə bilər" qaydası hər yerdə eynidir.
 *
 * Qeyd: Üzv olmayan istifadəçiyə 403 yox, 404 qaytarırıq — layihənin
 * mövcud olub-olmadığı belə xaricə sızmasın.
 */

const Project = require("../models/Project");
const Task = require("../models/Task");
const { ROLES } = require("../models/User");
const AppError = require("./AppError");

const { PROJECT_ROLES, PROJECT_STATUS } = Project;

const MANAGE_ROLES = [PROJECT_ROLES.OWNER, PROJECT_ROLES.MANAGER];

function isAdmin(user) {
  return user.role === ROLES.ADMIN;
}

/**
 * @param {string} projectId
 * @param {{ id: string, role: string }} user
 * @param {{ roles?: string[] }} [options] — icazə verilən layihə rolları
 * @returns {Promise<{ project: import('mongoose').Document, memberRole: string }>}
 */
async function getProjectWithAccess(projectId, user, { roles } = {}) {
  const project = await Project.findById(projectId);
  if (!project) throw AppError.notFound("Project not found");

  const memberRole = project.getMemberRole(user.id);
  const admin = isAdmin(user);

  if (!memberRole && !admin) throw AppError.notFound("Project not found");

  if (roles && !admin && !roles.includes(memberRole)) {
    throw AppError.forbidden();
  }

  return { project, memberRole: memberRole ?? "admin" };
}

async function getTaskWithAccess(taskId, user) {
  const task = await Task.findById(taskId);
  if (!task) throw AppError.notFound("Task not found");

  try {
    const { project, memberRole } = await getProjectWithAccess(
      task.project,
      user,
    );
    return { task, project, memberRole };
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 404)
      throw AppError.notFound("Task not found");
    throw err;
  }
}

function canManage(memberRole) {
  return memberRole === "admin" || MANAGE_ROLES.includes(memberRole);
}

function assertProjectActive(project) {
  if (project.status === PROJECT_STATUS.ARCHIVED) {
    throw AppError.badRequest(
      "Project is archived. Unarchive it to make changes.",
      {
        code: "PROJECT_ARCHIVED",
      },
    );
  }
}

/** İstifadəçinin üzv olduğu layihələrin id-ləri */
async function getUserProjectIds(userId) {
  return Project.distinct("_id", { "members.user": userId });
}

module.exports = {
  getProjectWithAccess,
  getTaskWithAccess,
  getUserProjectIds,
  canManage,
  assertProjectActive,
  isAdmin,
  MANAGE_ROLES,
};
