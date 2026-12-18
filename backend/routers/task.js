"use strict";

/**
 * routers/task.js
 * ------------------------------------------------------------
 * /api/v1/tasks/* route-ları.
 *
 *   GET    /                   → listTasks
 *   POST   /                   → createTask
 *   GET    /:taskId            → getTask
 *   PATCH  /:taskId            → updateTask
 *   DELETE /:taskId            → deleteTask
 *   *      /:taskId/comments/* → routers/comment.js (iç-içə router)
 */

const express = require("express");
const controller = require("../controllers/task");
const commentRoutes = require("./comment");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../validators/task");

const router = express.Router();

// Bütün tapşırıq (və şərh) route-ları giriş tələb edir.
// Bu sətir şərh router-indən ƏVVƏL gəldiyi üçün şərhləri də qoruyur.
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
// Şərh router-i { mergeParams: true } ilə yaradılıb ki, :taskId orada da görünsün
router.use("/:taskId/comments", commentRoutes);

module.exports = router;
