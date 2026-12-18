"use strict";

/**
 * routers/project.js
 * ------------------------------------------------------------
 * /api/v1/projects/* route-ları.
 *
 *   GET    /                            → listProjects
 *   POST   /                            → createProject
 *   GET    /:projectId                  → getProject
 *   PATCH  /:projectId                  → updateProject      [owner/manager]
 *   DELETE /:projectId                  → deleteProject      [owner]
 *   GET    /:projectId/stats            → getProjectStats
 *   POST   /:projectId/members          → addMember          [owner/manager]
 *   PATCH  /:projectId/members/:userId  → updateMemberRole   [owner]
 *   DELETE /:projectId/members/:userId  → removeMember
 *
 * Layihə rollarının yoxlanması router-də yox, controller-də aparılır
 * (utils/projectAccess.js): rol layihədən asılıdır, onu bilmək üçün əvvəlcə
 * layihəni bazadan oxumaq lazımdır.
 */

const express = require("express");
const controller = require("../controllers/project");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../validators/project");

const router = express.Router();

// Bütün layihə route-ları giriş tələb edir
router.use(protect);

// router.route(path) — eyni ünvan üçün bir neçə HTTP metodunu zəncirlə yazmaq
router
  .route("/")
  .get(validate(schemas.listProjects), controller.listProjects)
  .post(validate(schemas.createProject), controller.createProject);

router
  .route("/:projectId")
  .get(validate(schemas.projectIdParam), controller.getProject)
  .patch(validate(schemas.updateProject), controller.updateProject)
  .delete(validate(schemas.projectIdParam), controller.deleteProject);

router.get(
  "/:projectId/stats",
  validate(schemas.projectIdParam),
  controller.getProjectStats,
);

router.post(
  "/:projectId/members",
  validate(schemas.addMember),
  controller.addMember,
);
router
  .route("/:projectId/members/:userId")
  .patch(validate(schemas.updateMember), controller.updateMemberRole)
  .delete(validate(schemas.memberParams), controller.removeMember);

module.exports = router;
