"use strict";

const express = require("express");
const controller = require("../controllers/task");
const commentRoutes = require("./comment");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../utils/validators/task");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(validate(schemas.listTasks), controller.listTasks)
  .post(validate(schemas.createTask), controller.createTask);

router
  .route("/:taskId")
  .get(validate(schemas.taskIdParam), controller.getTask)
  .patch(validate(schemas.updateTask), controller.updateTask)
  .delete(validate(schemas.taskIdParam), controller.deleteTask);

// İç-içə route: /tasks/:taskId/comments
router.use("/:taskId/comments", commentRoutes);

module.exports = router;
