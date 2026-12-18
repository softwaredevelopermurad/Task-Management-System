/**
 * controllers/task.js
 * ------------------------------------------------------------
 * Tapşırıqlar.
 *
 *   GET    /tasks            — filtr, axtarış, sıralama, səhifələmə ilə siyahı
 *   POST   /tasks            — yeni tapşırıq (body.project vacibdir)
 *   GET    /tasks/:taskId    — bir tapşırıq
 *   PATCH  /tasks/:taskId    — yenilə (status, assignee, ...)
 *   DELETE /tasks/:taskId    — sil (şərhləri ilə birlikdə)
 *
 * İcazələr:
 *   owner/manager/admin — istənilən tapşırığı redaktə edir və silir
 *   member              — yalnız özünün yaratdığı və ya özünə təyin olunanı
 *                         redaktə edir; yalnız özünün yaratdığını silir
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

// ?sort= ilə icazə verilən sahələr (API adı → bazadakı sahə).
// "priority" əslində priorityRank-a görə sıralanır (low < medium < high < urgent)
const TASK_SORT_FIELDS = {
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  dueDate: "dueDate",
  priority: "priorityRank",
  title: "title",
  status: "status",
};

// Cavabda id-lərin yerinə qoyulan məlumatlar
const POPULATE = [
  { path: "assignee", select: "name email" },
  { path: "createdBy", select: "name email" },
  { path: "project", select: "name status" },
];

/**
 * Tapşırıq yalnız layihənin ÜZVÜNƏ təyin oluna bilər.
 * assigneeId null/undefined-dirsə (təyin olunmur) — yoxlama keçir.
 */
function assertAssigneeIsMember(project, assigneeId) {
  if (assigneeId && !project.getMemberRole(assigneeId)) {
    throw AppError.badRequest("Assignee must be a member of the project", {
      code: "INVALID_ASSIGNEE",
    });
  }
}

/**
 * İstifadəçi bu tapşırığı redaktə edə bilərmi?
 *  - owner/manager/admin → həmişə
 *  - member → tapşırığı özü yaradıbsa və ya özünə təyin olunubsa
 * Diqqət: task populate EDİLMƏMİŞ olmalıdır (createdBy/assignee hələ ObjectId).
 */
function canEditTask(task, memberRole, userId) {
  if (canManage(memberRole)) return true;
  return String(task.createdBy) === userId || String(task.assignee) === userId;
}

/**
 * Query parametrlərindən MongoDB filtri qurur.
 * Bütün query dəyərləri artıq Joi ilə yoxlanıb və çevrilib
 * (status massivdir, overdue boolean-dır, dueFrom Date-dir və s.).
 *
 * Nümunə: ?project=X&status=todo&status=review&assignee=me&overdue=true →
 *   { project: X, status: { $in: ["todo","review"] }, assignee: <mənim id>,
 *     dueDate: { $lt: now } }
 */
async function buildTaskFilter(query, user) {
  const filter = {};

  // 1) Hansı layihələr? Yalnız istifadəçinin girişi olanlar.
  if (query.project) {
    await getProjectWithAccess(query.project, user); // üzv deyilsə 404
    filter.project = query.project;
  } else if (!isAdmin(user)) {
    // Layihə göstərilməyib → üzv olduğum BÜTÜN layihələr
    filter.project = { $in: await getUserProjectIds(user._id) };
  }
  // (Admin və layihə göstərilməyib → filtr yoxdur, bütün tapşırıqlar)

  // 2) Digər filtrlər
  // ?status=todo&status=done → status bu siyahıdan biri olsun ($in)
  if (query.status?.length) filter.status = { $in: query.status };
  if (query.priority?.length) filter.priority = { $in: query.priority };
  // tags massivdir; MongoDB-də massivə bərabərlik = "massivdə bu dəyər var"
  if (query.tag) filter.tags = query.tag;

  // assignee: "me" — mənə təyin olunanlar, "unassigned" — heç kimə, id — konkret şəxs
  if (query.assignee === "me") filter.assignee = user._id;
  else if (query.assignee === "unassigned") filter.assignee = null;
  else if (query.assignee) filter.assignee = query.assignee;

  // Başlıqda axtarış (hərf böyüklüyündən asılı olmayaraq)
  if (query.search) filter.title = new RegExp(escapeRegex(query.search), "i");

  // Son tarix aralığı: dueFrom ≤ dueDate ≤ dueTo
  if (query.dueFrom || query.dueTo) {
    filter.dueDate = {};
    if (query.dueFrom) filter.dueDate.$gte = query.dueFrom;
    if (query.dueTo) filter.dueDate.$lte = query.dueTo;
  }

  // Yalnız gecikmişlər: son tarix keçib VƏ status "done" deyil
  if (query.overdue === true) {
    // Mövcud dueDate şərtləri saxlanılır, üstünə $lt: now əlavə olunur
    filter.dueDate = { ...filter.dueDate, $lt: new Date() };
    // Status filtri varsa — ondan "done"-u çıxar; yoxdursa — "done olmayan"
    filter.status = query.status?.length
      ? { $in: query.status.filter((s) => s !== TASK_STATUS.DONE) }
      : { $ne: TASK_STATUS.DONE };
  }

  return filter;
}

/**
 * GET /tasks — tapşırıq siyahısı.
 * Query: page, limit, project, status, priority, assignee, tag, search,
 *        dueFrom, dueTo, overdue, sort   (bax: validators/task.js → listTasks)
 */
async function listTasks(req, res) {
  const filter = await buildTaskFilter(req.query, req.user);
  const { page, limit, skip } = getPagination(req.query);

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      // lean() toJSON transform-u işə salmır, ona görə daxili sahələri burada
      // açıq şəkildə çıxarırıq. priorityRank cavabda olmasa da, ona görə
      // sıralama işləyir — sıralama bazada, seçimdən (select) asılı olmadan aparılır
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

/**
 * POST /tasks
 * Body: { project, title, description?, status?, priority?, assignee?, dueDate?, tags? }
 * Layihənin istənilən üzvü tapşırıq yarada bilər (arxivləşməmiş layihədə).
 */
async function createTask(req, res) {
  const { project } = await getProjectWithAccess(req.body.project, req.user);
  assertProjectActive(project);
  assertAssigneeIsMember(project, req.body.assignee);

  // createdBy body-dən YOX, req.user-dən — başqasının adından yaratmaq olmaz
  const task = await Task.create({ ...req.body, createdBy: req.user._id });
  await task.populate(POPULATE);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Task created",
    data: { task },
  });
}

/**
 * GET /tasks/:taskId
 * Cavab: { task, permissions: { canEdit, canDelete }, myRole }
 * permissions frontend üçündür: "Redaktə" / "Sil" düymələrini göstərib-göstərməmək.
 * (Əsl yoxlama yenə də PATCH/DELETE zamanı serverdə aparılır.)
 */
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

/**
 * PATCH /tasks/:taskId
 * Body: dəyişdirilən sahələr (ən azı biri): title, description, status,
 *       priority, assignee, dueDate, tags.  project dəyişdirilə bilməz.
 */
async function updateTask(req, res) {
  const { task, project, memberRole } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );

  // 1) İcazə
  if (!canEditTask(task, memberRole, req.user.id)) {
    throw AppError.forbidden(
      "You can only edit tasks you created or that are assigned to you",
    );
  }
  // 2) Layihə arxivləşməyib
  assertProjectActive(project);
  // 3) Yeni assignee (göndərilibsə) layihənin üzvüdür
  //    "in" — açar body-də varmı (null göndərilsə də yoxlanılır)
  if ("assignee" in req.body)
    assertAssigneeIsMember(project, req.body.assignee);

  // save() — hook-lar işləsin: priorityRank yenilənir, status "done" olanda
  // completedAt yazılır (models/Task.js)
  task.set(req.body);
  await task.save();
  await task.populate(POPULATE);

  return sendSuccess(res, { message: "Task updated", data: { task } });
}

/**
 * DELETE /tasks/:taskId
 * Silə bilər: tapşırığı yaradan şəxs, owner/manager, admin.
 * (Tapşırıq sadəcə özünə təyin olunubsa — silə bilməz, yalnız redaktə edə bilər.)
 */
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

  // Əvvəl şərhlər, sonra tapşırıq — "yetim" şərh qalmasın
  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();

  return sendSuccess(res, { message: "Task deleted" });
}

module.exports = { listTasks, createTask, getTask, updateTask, deleteTask };
