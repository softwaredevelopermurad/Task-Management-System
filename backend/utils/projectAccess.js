"use strict";

/**
 * utils/projectAccess.js
 * ------------------------------------------------------------
 * İcazə yoxlaması bir yerdə. Bütün controller-lər bunu istifadə edir,
 * beləliklə "kim nəyi görə bilər" qaydası hər yerdə eynidir.
 *
 * Əsas qayda: istifadəçi yalnız ÜZV olduğu layihələri (və onların
 * tapşırıqlarını, şərhlərini) görür. Sistem admini hamısını görür.
 *
 * Qeyd: Üzv olmayan istifadəçiyə 403 yox, 404 qaytarırıq — layihənin
 * mövcud olub-olmadığı belə xaricə sızmasın.
 */

const Project = require("../models/Project");
const Task = require("../models/Task");
const { ROLES } = require("../models/User");
const AppError = require("./AppError");

const { PROJECT_ROLES, PROJECT_STATUS } = Project;

// "İdarəedici" layihə rolları: layihəni redaktə etmək, üzv əlavə etmək,
// istənilən tapşırığı dəyişmək/silmək hüququ olanlar
const MANAGE_ROLES = [PROJECT_ROLES.OWNER, PROJECT_ROLES.MANAGER];

/** İstifadəçi sistem adminidirmi? (user.role === "admin") */
function isAdmin(user) {
  return user.role === ROLES.ADMIN;
}

/**
 * Layihəni tapır və istifadəçinin ona girişini yoxlayır.
 *
 * Addımlar:
 *  1. Layihə yoxdursa → 404
 *  2. İstifadəçi nə üzv, nə admindirsə → 404 (layihənin varlığını gizlədirik)
 *  3. roles verilibsə və istifadəçinin rolu siyahıda yoxdursa → 403
 *     (admin bu yoxlamanı keçir)
 *
 * memberRole qaytarılır: "owner" | "manager" | "member" — üzv olmayan
 * admin üçün isə "admin" sözü (controller-lər icazəni buna görə hesablayır).
 *
 * İstifadə:
 *   const { project } = await getProjectWithAccess(id, req.user);                   // hər üzv
 *   const { project } = await getProjectWithAccess(id, req.user, { roles: MANAGE_ROLES }); // owner/manager
 *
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

  // Üzv deyil və admin deyil → layihə "yoxdur"
  if (!memberRole && !admin) throw AppError.notFound("Project not found");

  // Üzvdür, amma bu əməliyyat üçün rolu çatmır (məs. member layihəni silmək istəyir)
  if (roles && !admin && !roles.includes(memberRole)) {
    throw AppError.forbidden();
  }

  // Admin layihənin üzvü deyilsə memberRole null olur → "admin" yazırıq.
  // Diqqət: admin həm də üzvdürsə, onun layihədəki rolu qaytarılır.
  return { project, memberRole: memberRole ?? "admin" };
}

/**
 * Tapşırığı tapır və onun layihəsinə girişi yoxlayır.
 * Tapşırığın öz icazəsi yoxdur — kim layihəni görürsə, tapşırığı da görür.
 *
 * Layihə üçün 404 gəlsə, mesaj "Task not found"-a çevrilir: istifadəçi
 * tapşırığı soruşub, layihə haqqında məlumat almamalıdır.
 *
 * @returns {Promise<{ task, project, memberRole }>}
 */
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
    throw err; // digər xətalar (DB xətası və s.) olduğu kimi ötürülür
  }
}

/**
 * Bu rol layihəni idarə edə bilərmi? (owner, manager və ya admin)
 * @param {string} memberRole — getProjectWithAccess-in qaytardığı rol
 */
function canManage(memberRole) {
  return memberRole === "admin" || MANAGE_ROLES.includes(memberRole);
}

/**
 * Layihə arxivləşibsə xəta atır (400 PROJECT_ARCHIVED).
 * Arxivləşmiş layihə "yalnız oxumaq üçün"dür: yeni tapşırıq/şərh yaratmaq,
 * tapşırığı redaktə etmək olmur. Arxivdən çıxarmaq üçün PATCH /projects/:id
 * ilə status: "active" göndərilir.
 */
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

/**
 * İstifadəçinin üzv olduğu layihələrin id-ləri.
 * distinct — yalnız _id-ləri qaytarır (bütün sənədləri yox) → yüngül sorğu.
 * Tapşırıq siyahısı və dashboard "yalnız mənim layihələrim" filtri üçün işlədir.
 */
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
