"use strict";

const { Joi, objectId, pagination } = require("./common");

const content = Joi.string().trim().min(1).max(2000);

const listComments = {
  params: Joi.object({ taskId: objectId.required() }),
  query: Joi.object({ ...pagination }),
};

const createComment = {
  params: Joi.object({ taskId: objectId.required() }),
  body: Joi.object({ content: content.required() }),
};

const commentParams = {
  params: Joi.object({
    taskId: objectId.required(),
    commentId: objectId.required(),
  }),
};

const updateComment = {
  params: commentParams.params,
  body: Joi.object({ content: content.required() }),
};

module.exports = { listComments, createComment, commentParams, updateComment };
