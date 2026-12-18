"use strict";

/**
 * routers/comment.js
 * ------------------------------------------------------------
 * ⚠ BU FAYL GÖNDƏRİLƏN KODDA YOX İDİ (routers/project.js iki dəfə
 *   yapışdırılmışdı). routers/task.js onu require("./comment") ilə tələb
 *   etdiyi üçün, controllers/comment.js və validators/comment.js əsasında
 *   yenidən yazılıb. Sizdə öz versiyanız varsa, onu saxlaya bilərsiniz —
 *   əsas şərt `mergeParams: true`-dur.
 *
 * /api/v1/tasks/:taskId/comments/* route-ları:
 *
 *   GET    /             → listComments
 *   POST   /             → createComment
 *   PATCH  /:commentId   → updateComment
 *   DELETE /:commentId   → deleteComment
 */

const express = require("express");
const controller = require("../controllers/comment");
const validate = require("../middleware/validate");
const schemas = require("../validators/comment");

// mergeParams: true — valideyn route-un (/tasks/:taskId) parametrləri bu
// router-də də görünsün. Bunsuz req.params.taskId undefined olardı.
const router = express.Router({ mergeParams: true });

// protect burada lazım deyil: routers/task.js-də router.use(protect) bu
// router qoşulmazdan ƏVVƏL yazılıb — bütün şərh sorğuları artıq yoxlanıb.

router
  .route("/")
  .get(validate(schemas.listComments), controller.listComments)
  .post(validate(schemas.createComment), controller.createComment);

router
  .route("/:commentId")
  .patch(validate(schemas.updateComment), controller.updateComment)
  .delete(validate(schemas.commentParams), controller.deleteComment);

module.exports = router;
