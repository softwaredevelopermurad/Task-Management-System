"use strict";

const express = require("express");
const controller = require("../controllers/comment");
const validate = require("../middleware/validate");
const schemas = require("../utils/validators/comment");

// mergeParams: valideyn route-dakı :taskId burada da görünsün.
// protect artıq routers/task.js-də tətbiq olunub.
const router = express.Router({ mergeParams: true });

router
  .route("/")
  .get(validate(schemas.listComments), controller.listComments)
  .post(validate(schemas.createComment), controller.createComment);

router
  .route("/:commentId")
  .patch(validate(schemas.updateComment), controller.updateComment)
  .delete(validate(schemas.commentParams), controller.deleteComment);

module.exports = router;
