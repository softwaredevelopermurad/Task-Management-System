/**
 * controllers/project.js
 * ------------------------------------------------------------
 * Layihələr və üzvlər.
 *
 *   GET    /projects                              — mənim layihələrim
 *   POST   /projects                              — yeni layihə
 *   GET    /projects/:projectId                   — layihə detalları (+üzvlər)
 *   PATCH  /projects/:projectId                   — [owner/manager] redaktə, arxivləmə
 *   DELETE /projects/:projectId                   — [owner] sil (tapşırıq+şərhlərlə birlikdə)
 *   GET    /projects/:projectId/stats             — tapşırıq statistikası
 *   POST   /projects/:projectId/members           — [owner/manager] üzv əlavə et
 *   PATCH  /projects/:projectId/members/:userId   — [owner] üzvün rolunu dəyiş
 *   DELETE /projects/:projectId/members/:userId   — üzvü çıxar / layihədən çıx
 *
 * Sistem admini hər yerdə owner hüquqlarına malikdir (getProjectWithAccess).
 * Üzv olmayan istifadəçi layihəni "görmür" — 404 alır.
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

// ?sort= ilə icazə verilən sahələr (API adı → bazadakı sahə)
const PROJECT_SORT_FIELDS = {
  name: "name",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
};

// İstifadəçi haqqında cavaba qoyulan qısa məlumat
const USER_PREVIEW = "name email";

/**
 * Layihədəki istifadəçi id-lərini real istifadəçi məlumatı ilə əvəz edir:
 *   owner: ObjectId          → owner: { _id, name, email }
 *   members[].user: ObjectId → members[].user: { _id, name, email }
 * Bir neçə controller cavab verməzdən əvvəl bunu çağırır.
 */
async function populateProject(project) {
  await project.populate([
    { path: "owner", select: USER_PREVIEW },
    { path: "members.user", select: USER_PREVIEW },
  ]);
  return project;
}

/**
 * GET /projects?search=&status=&sort=&page=&limit=
 * İstifadəçinin layihələri (admin üçün — bütün layihələr), səhifələnmiş.
 * Hər layihəyə əlavə olaraq memberCount və myRole sahələri qoşulur.
 */
async function listProjects(req, res) {
  const { search, status, sort } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  // Admin bütün layihələri görür, digərləri yalnız üzv olduqlarını
  const filter = isAdmin(req.user) ? {} : { "members.user": req.user._id };
  if (status) filter.status = status; // active / archived
  // Ada görə axtarış: hərf böyüklüyündən asılı olmayaraq ("i"), mətnin
  // istənilən yerində. escapeRegex — istifadəçi regex simvolları yaza bilməsin
  if (search) filter.name = new RegExp(escapeRegex(search), "i");

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .select("-__v")
      .populate("owner", USER_PREVIEW)
      // Default: son yenilənənlər əvvəl
      .sort(parseSort(sort, PROJECT_SORT_FIELDS, { updatedAt: -1 }))
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  // Frontend üçün: hər layihədə mənim rolum
  // (members.user populate edilməyib → m.user ObjectId-dir, String() ilə müqayisə)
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

/**
 * POST /projects
 * Body:  { name, description? }
 * Yaradan şəxs avtomatik owner olur və üzvlər siyahısına "owner" rolu ilə düşür.
 */
async function createProject(req, res) {
  const project = await Project.create({
    ...req.body, // yalnız name, description (validator qalanını silib)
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

/**
 * GET /projects/:projectId
 * Layihənin detalları, üzvləri və istifadəçinin bu layihədəki rolu (myRole).
 * Frontend myRole-a baxıb düymələri göstərir/gizlədir (məs. "Sil" yalnız owner-ə).
 */
async function getProject(req, res) {
  const { project, memberRole } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  await populateProject(project);
  return sendSuccess(res, { data: { project, myRole: memberRole } });
}

/**
 * PATCH /projects/:projectId — yalnız owner/manager.
 * Body: { name?, description?, status? }
 * Arxivləmək: { status: "archived" }, arxivdən çıxarmaq: { status: "active" }.
 */
async function updateProject(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
    {
      roles: MANAGE_ROLES, // member → 403
    },
  );

  project.set(req.body); // yalnız validator-un buraxdığı sahələr
  await project.save();
  await populateProject(project);

  return sendSuccess(res, { message: "Project updated", data: { project } });
}

/**
 * DELETE /projects/:projectId — yalnız owner (və admin).
 * Layihə ilə birlikdə onun BÜTÜN tapşırıqları və şərhləri silinir.
 */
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
  // (Əks ardıcıllıqda layihə silinib, tapşırıqlar "yetim" qala bilərdi.)
  const taskIds = await Task.distinct("_id", { project: project._id });
  if (taskIds.length) {
    await Comment.deleteMany({ task: { $in: taskIds } });
    await Task.deleteMany({ project: project._id });
  }
  await project.deleteOne();

  return sendSuccess(res, { message: "Project deleted" });
}

/**
 * GET /projects/:projectId/stats — layihənin tapşırıq statistikası.
 * Cavab: { total, byStatus, byPriority, overdue, completionRate }
 *   completionRate — bitmiş tapşırıqların faizi (0–100, tam ədəd)
 */
async function getProjectStats(req, res) {
  const { project } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  const now = new Date();

  // Üç sorğu paralel
  const [byStatus, byPriority, overdue] = await Promise.all([
    // Statusa görə say: [{ _id: "todo", count: 4 }, ...]
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    // Prioritetə görə say: [{ _id: "high", count: 2 }, ...]
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]),
    // Gecikmiş: bitməyib və son tarixi keçib
    Task.countDocuments({
      project: project._id,
      status: { $ne: TASK_STATUS.DONE },
      dueDate: { $lt: now },
    }),
  ]);

  /**
   * Aggregate nəticəsini obyektə çevirir və OLMAYAN açarlara 0 yazır:
   *   rows = [{ _id: "todo", count: 4 }], keys = ["todo", "done"]
   *   → { todo: 4, done: 0 }
   */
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
      // 0-a bölmə olmasın: tapşırıq yoxdursa 0%
      completionRate: total
        ? Math.round((statusCounts[TASK_STATUS.DONE] / total) * 100)
        : 0,
    },
  });
}

/**
 * POST /projects/:projectId/members — yalnız owner/manager.
 * Body: { email, role? }   role: "member" (default) və ya "manager"
 * İstifadəçi e-poçtuna görə tapılır (aktiv olmalıdır).
 *
 * Xətalar: 403 — manager manager əlavə etmək istəyir
 *          404 USER_NOT_FOUND — belə aktiv istifadəçi yoxdur
 *          409 ALREADY_MEMBER — artıq üzvdür
 */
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

  // Yalnız _id lazımdır — bütün sənədi çəkməyə ehtiyac yoxdur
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
  // save() zamanı MAX_MEMBERS (100) yoxlaması da işləyir
  await project.save();
  await populateProject(project);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Member added",
    data: { project },
  });
}

/**
 * PATCH /projects/:projectId/members/:userId — yalnız owner.
 * Body: { role }  "member" ↔ "manager"
 * Owner-in rolunu dəyişmək olmaz; "owner" rolunu vermək də olmaz
 * (validator yalnız manager/member qəbul edir).
 */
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

/**
 * DELETE /projects/:projectId/members/:userId
 * İki ssenari:
 *  - userId = mənim id-m → layihədən ÇIXIRAM (istənilən üzv edə bilər, owner-dən başqa)
 *  - userId = başqası    → üzvü ÇIXARIRAM (icazə qaydaları aşağıda)
 *
 * Çıxarılan üzvün tapşırıqları "təyin olunmamış" (assignee: null) olur.
 */
async function removeMember(req, res) {
  // roles verilmir: istənilən üzv bura daxil ola bilər (özü çıxmaq üçün)
  const { project, memberRole } = await getProjectWithAccess(
    req.params.projectId,
    req.user,
  );
  const targetId = req.params.userId;
  const isSelf = targetId === req.user.id;

  const target = project.members.find((m) => String(m.user) === targetId);
  if (!target) throw AppError.notFound("Member not found");

  // Owner-siz layihə qalmasın
  if (target.role === PROJECT_ROLES.OWNER) {
    throw AppError.badRequest(
      "The project owner cannot be removed. Delete the project instead.",
    );
  }

  // Özün çıxa bilərsən; başqasını çıxarmaq üçün owner/manager olmalısan.
  // Manager başqa manager-i çıxara bilməz.
  // Qeyd: memberRole "admin" yalnız admin layihənin üzvü OLMAYANDA olur;
  // admin həm də adi üzvdürsə, burada onun layihə rolu yoxlanılır.
  if (!isSelf) {
    const allowed =
      memberRole === "admin" ||
      memberRole === PROJECT_ROLES.OWNER ||
      (memberRole === PROJECT_ROLES.MANAGER &&
        target.role === PROJECT_ROLES.MEMBER);
    if (!allowed) throw AppError.forbidden();
  }

  // Üzvü siyahıdan çıxar
  project.members = project.members.filter((m) => String(m.user) !== targetId);
  await project.save();

  // Çıxarılan üzvün tapşırıqları "təyin olunmamış" olur
  // (layihədə olmayan şəxsə təyin olunmuş tapşırıq qalmasın)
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
