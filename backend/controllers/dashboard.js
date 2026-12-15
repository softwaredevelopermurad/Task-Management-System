"use strict";

/**
 * controllers/dashboard.js
 * ------------------------------------------------------------
 * GET /dashboard — frontend-in ana səhifəsi üçün bir sorğuda xülasə:
 *   - mənə təyin olunan tapşırıqların statusa görə sayı
 *   - gecikmiş tapşırıqlarım
 *   - yaxın 7 gündə bitməli olanlar
 *   - layihə sayı
 */

const Task = require("../models/Task");
const { sendSuccess } = require("../utils/apiResponse");
const { getUserProjectIds } = require("../utils/projectAccess");

const { TASK_STATUS } = Task;
const DAY_MS = 24 * 60 * 60 * 1000;

async function getDashboard(req, res) {
  const userId = req.user._id;
  const now = new Date();
  const weekLater = new Date(now.getTime() + 7 * DAY_MS);

  const projectIds = await getUserProjectIds(userId);
  const myTasks = { project: { $in: projectIds }, assignee: userId };
  const notDone = { $ne: TASK_STATUS.DONE };

  const [byStatus, overdueCount, dueSoon] = await Promise.all([
    Task.aggregate([
      { $match: myTasks },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Task.countDocuments({ ...myTasks, status: notDone, dueDate: { $lt: now } }),
    Task.find({
      ...myTasks,
      status: notDone,
      dueDate: { $gte: now, $lte: weekLater },
    })
      .select("title status priority dueDate project")
      .populate("project", "name")
      .sort({ dueDate: 1, _id: 1 })
      .limit(10)
      .lean(),
  ]);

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
        total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        byStatus: statusCounts,
        overdue: overdueCount,
      },
      dueSoon,
    },
  });
}

module.exports = { getDashboard };
