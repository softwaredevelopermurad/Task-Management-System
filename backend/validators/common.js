"use strict";

/**
 * validators/comment.js
 * ------------------------------------------------------------
 * /api/v1/tasks/:taskId/comments/* endpoint-ləri üçün Joi sxemləri.
 */

const { Joi, objectId, pagination } = require("./common");

// Şərhin mətni: boşluqlar silindikdən sonra 1–2000 simvol
const content = Joi.string().trim().min(1).max(2000);

/** GET /tasks/:taskId/comments?page=&limit= */
const listComments = {
  params: Joi.object({ taskId: objectId.required() }),
  query: Joi.object({ ...pagination }),
};

/** POST /tasks/:taskId/comments — { content } */
const createComment = {
  params: Joi.object({ taskId: objectId.required() }),
  body: Joi.object({ content: content.required() }),
};

/** DELETE /tasks/:taskId/comments/:commentId — yalnız URL parametrləri */
const commentParams = {
  params: Joi.object({
    taskId: objectId.required(),
    commentId: objectId.required(),
  }),
};

/** PATCH /tasks/:taskId/comments/:commentId — { content } */
const updateComment = {
  params: commentParams.params, // yuxarıdakı sxem təkrar istifadə olunur
  body: Joi.object({ content: content.required() }),
};

module.exports = { listComments, createComment, commentParams, updateComment };
