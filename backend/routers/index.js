"use strict";

/**
 * routers/index.js
 * ------------------------------------------------------------
 * Bütün API route-larının bir yerdə birləşdirilməsi.
 * app.js-də "/api/v1" prefiksi ilə qoşulur:
 *   app.use("/api/v1", apiLimiter, apiRoutes);
 *
 * Nəticədə ünvanlar belə alınır:
 *   /api/v1/auth/...       → routers/auth.js
 *   /api/v1/users/...      → routers/user.js
 *   /api/v1/projects/...   → routers/project.js
 *   /api/v1/tasks/...      → routers/task.js  (+ /tasks/:taskId/comments → routers/comment.js)
 *   /api/v1/dashboard      → routers/dashboard.js
 *
 * "v1" — API versiyası: gələcəkdə köhnə frontend-ləri sındırmadan /api/v2
 * əlavə etmək olar.
 *
 * Qeyd: /health burada deyil — app.js-də ayrıca, rate limit-siz qoşulur.
 */

const express = require("express");

const authRoutes = require("./auth");
const userRoutes = require("./user");
const projectRoutes = require("./project");
const taskRoutes = require("./task");
const dashboardRoutes = require("./dashboard");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/projects", projectRoutes);
router.use("/tasks", taskRoutes);
router.use("/dashboard", dashboardRoutes);

module.exports = router;
