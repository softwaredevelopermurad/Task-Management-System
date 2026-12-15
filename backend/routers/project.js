"use strict";

const express = require("express");
const controller = require("../controllers/project");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../utils/validators/project");

const router = express.Router();

router.use(protect);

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
