/**
 * controllers/dashboard.js
 * ------------------------------------------------------------
 * GET /dashboard — frontend-in ana səhifəsi üçün bir sorğuda xülasə:
 *   - mənə təyin olunan tapşırıqların statusa görə sayı
 *   - gecikmiş tapşırıqlarım
 *   - yaxın 7 gündə bitməli olanlar
 *   - layihə sayı
 *
 * Niyə bir endpoint? Frontend ana səhifə üçün 4 ayrı sorğu göndərmək
 * əvəzinə bir sorğu ilə hər şeyi alır — səhifə daha tez açılır.
 *
 * Cavab nümunəsi:
 *   {
 *     projectCount: 3,
 *     myTasks: { total: 12, byStatus: { todo: 5, in_progress: 4, review: 1, done: 2 }, overdue: 2 },
 *     dueSoon: [ { title, status, priority, dueDate, project: { name } }, ... ]
 *   }
 */

const Task = require("../models/Task");
const { sendSuccess } = require("../utils/apiResponse");
const { getUserProjectIds } = require("../utils/projectAccess");

const { TASK_STATUS } = Task;
// Bir günün millisaniyə ilə uzunluğu
const DAY_MS = 24 * 60 * 60 * 1000;

async function getDashboard(req, res) {
  const userId = req.user._id;
  const now = new Date();
  const weekLater = new Date(now.getTime() + 7 * DAY_MS); // indidən 7 gün sonra

  // Yalnız HAZIRDA üzv olduğum layihələrin tapşırıqları sayılır
  // (layihədən çıxarılmışamsa, oradakı köhnə tapşırıqlar görünməsin)
  const projectIds = await getUserProjectIds(userId);
  // Ortaq filtr: mənim layihələrimdə, mənə təyin olunan tapşırıqlar
  const myTasks = { project: { $in: projectIds }, assignee: userId };
  // "Bitməmiş" şərti: status "done" deyil
  const notDone = { $ne: TASK_STATUS.DONE };

  // Üç sorğu PARALEL işləyir (bir-birindən asılı deyillər)
  const [byStatus, overdueCount, dueSoon] = await Promise.all([
    // 1) Statusa görə qruplaşdırıb say: [{ _id: "todo", count: 5 }, ...]
    //    Qeyd: aggregate-də Mongoose tip çevirməsi etmir — dəyərlər ObjectId
    //    olmalıdır. userId və projectIds artıq ObjectId-dir.
    Task.aggregate([
      { $match: myTasks },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    // 2) Gecikmiş: bitməyib VƏ son tarix keçib
    Task.countDocuments({ ...myTasks, status: notDone, dueDate: { $lt: now } }),
    // 3) Tezliklə: bitməyib VƏ son tarix indi ilə 7 gün arasındadır
    Task.find({
      ...myTasks,
      status: notDone,
      dueDate: { $gte: now, $lte: weekLater },
    })
      .select("title status priority dueDate project") // yalnız lazımi sahələr
      .populate("project", "name") // layihənin adı
      .sort({ dueDate: 1, _id: 1 }) // ən təcili əvvəl
      .limit(10) // ana səhifədə maks. 10 ədəd
      .lean(),
  ]);

  // Aggregate yalnız mövcud statusları qaytarır (heç "review" yoxdursa, o sətir
  // də olmur). Frontend-in işi asan olsun deyə HƏR status üçün say yazırıq:
  // { todo: 5, in_progress: 0, review: 0, done: 2 }
  const statusCounts = Object.fromEntries(
    Object.values(TASK_STATUS).map((s) => [
      s,
      byStatus.find((r) => r._id === s)?.count ?? 0,
    ]),
  );

  return sendSuccess(res, {
    data: {
      projectCount: projectIds.length,
      myTasks: {
        // Bütün statusların cəmi
        total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        byStatus: statusCounts,
        overdue: overdueCount,
      },
      dueSoon,
    },
  });
}

module.exports = { getDashboard };
