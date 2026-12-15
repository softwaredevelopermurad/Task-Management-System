"use strict";

/**
 * routers/index.js
 * ------------------------------------------------------------
 * Bütün API route-larının bir yerdə birləşdirilməsi.
 * app.js-də "/api/v1" prefiksi ilə qoşulur.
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
