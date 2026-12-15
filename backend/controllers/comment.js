"use strict";

/**
 * controllers/comment.js
 * ------------------------------------------------------------
 * GET    /tasks/:taskId/comments              — şərhlər (köhnədən yeniyə)
 * POST   /tasks/:taskId/comments              — şərh yaz
 * PATCH  /tasks/:taskId/comments/:commentId   — öz şərhini redaktə et
 * DELETE /tasks/:taskId/comments/:commentId   — sil (müəllif və ya owner/manager)
 */

const Comment = require("../models/Comment");
const AppError = require("../utils/AppError");
const { sendSuccess } = require("../utils/apiResponse");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const {
  getTaskWithAccess,
  canManage,
  assertProjectActive,
} = require("../utils/projectAccess");

const AUTHOR_FIELDS = "name email";

async function findCommentOfTask(commentId, taskId) {
  const comment = await Comment.findOne({ _id: commentId, task: taskId });
  if (!comment) throw AppError.notFound("Comment not found");
  return comment;
}

async function listComments(req, res) {
  const { task } = await getTaskWithAccess(req.params.taskId, req.user);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { task: task._id };

  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .select("-__v")
      .populate("author", AUTHOR_FIELDS)
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Comment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { comments },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function createComment(req, res) {
  const { task, project } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );
  assertProjectActive(project);

  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    content: req.body.content,
  });
  await comment.populate("author", AUTHOR_FIELDS);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Comment added",
    data: { comment },
  });
}

async function updateComment(req, res) {
  const { task, project } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );
  assertProjectActive(project);
  const comment = await findCommentOfTask(req.params.commentId, task._id);

  // Başqasının sözlərini heç kim (admin də) dəyişə bilməz
  if (String(comment.author) !== req.user.id) {
    throw AppError.forbidden("You can only edit your own comments");
  }

  comment.content = req.body.content;
  comment.editedAt = new Date();
  await comment.save();
  await comment.populate("author", AUTHOR_FIELDS);

  return sendSuccess(res, { message: "Comment updated", data: { comment } });
}

async function deleteComment(req, res) {
  const { task, memberRole } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );
  const comment = await findCommentOfTask(req.params.commentId, task._id);

  if (String(comment.author) !== req.user.id && !canManage(memberRole)) {
    throw AppError.forbidden("You can only delete your own comments");
  }

  await comment.deleteOne();
  return sendSuccess(res, { message: "Comment deleted" });
}

module.exports = { listComments, createComment, updateComment, deleteComment };
