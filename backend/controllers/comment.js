/**
 * controllers/comment.js
 * ------------------------------------------------------------
 * Tapşırıqlara yazılan şərhlər. Bütün route-lar tapşırığın altındadır
 * (routers/task.js → router.use("/:taskId/comments", commentRoutes)):
 *
 *   GET    /tasks/:taskId/comments              — şərhlər (köhnədən yeniyə)
 *   POST   /tasks/:taskId/comments              — şərh yaz
 *   PATCH  /tasks/:taskId/comments/:commentId   — öz şərhini redaktə et
 *   DELETE /tasks/:taskId/comments/:commentId   — sil (müəllif və ya owner/manager)
 *
 * İcazə: şərhləri görmək və yazmaq üçün tapşırığın layihəsinə üzv olmaq
 * kifayətdir (getTaskWithAccess yoxlayır). Arxivləşmiş layihədə yeni şərh
 * yazmaq və redaktə etmək olmur.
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

// Şərhin müəllifi haqqında cavaba qoyulan sahələr (şifrə və s. yox)
const AUTHOR_FIELDS = "name email";

/**
 * Şərhi tapır, AMMA yalnız həmin tapşırığa aiddirsə.
 * { _id, task } ilə axtarmaq vacibdir: əks halda URL-də başqa tapşırığın
 * id-sini yazıb (girişi olan), görmədiyi tapşırığın şərhini dəyişmək olardı.
 */
async function findCommentOfTask(commentId, taskId) {
  const comment = await Comment.findOne({ _id: commentId, task: taskId });
  if (!comment) throw AppError.notFound("Comment not found");
  return comment;
}

/**
 * GET /tasks/:taskId/comments?page=1&limit=20
 * Tapşırığın şərhləri, köhnədən yeniyə (çat kimi), səhifələnmiş.
 */
async function listComments(req, res) {
  // Giriş yoxlaması: istifadəçi bu tapşırığı görə bilirmi?
  const { task } = await getTaskWithAccess(req.params.taskId, req.user);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { task: task._id };

  // Siyahı və ümumi say PARALEL çəkilir (Promise.all) — iki sorğu ardıcıl
  // gözlənilmir, cavab daha tez gəlir
  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .select("-__v")
      .populate("author", AUTHOR_FIELDS) // author id-si → { _id, name, email }
      .sort({ createdAt: 1, _id: 1 }) // köhnədən yeniyə; _id — sabit sıra üçün
      .skip(skip)
      .limit(limit)
      .lean(), // adi JS obyektləri (Mongoose sənədi yox) — daha sürətli, az yaddaş
    Comment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { comments },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

/**
 * POST /tasks/:taskId/comments
 * Body:  { content }
 * Cavab: 201 { comment } (müəllif məlumatı ilə)
 */
async function createComment(req, res) {
  const { task, project } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );
  assertProjectActive(project); // arxivləşmiş layihədə yazmaq olmaz

  // author body-dən YOX, req.user-dən götürülür — başqasının adından yazmaq olmaz
  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    content: req.body.content,
  });
  // Frontend dərhal müəllifin adını göstərə bilsin
  await comment.populate("author", AUTHOR_FIELDS);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Comment added",
    data: { comment },
  });
}

/**
 * PATCH /tasks/:taskId/comments/:commentId
 * Body: { content }
 * Yalnız şərhin MÜƏLLİFİ redaktə edə bilər.
 */
async function updateComment(req, res) {
  const { task, project } = await getTaskWithAccess(
    req.params.taskId,
    req.user,
  );
  assertProjectActive(project);
  const comment = await findCommentOfTask(req.params.commentId, task._id);

  // Başqasının sözlərini heç kim (admin də) dəyişə bilməz.
  // comment.author ObjectId-dir, req.user.id isə string → String() ilə müqayisə
  if (String(comment.author) !== req.user.id) {
    throw AppError.forbidden("You can only edit your own comments");
  }

  comment.content = req.body.content;
  comment.editedAt = new Date(); // "redaktə edilib" işarəsi
  await comment.save(); // save() — sxem yoxlamaları (maxlength və s.) işləsin
  await comment.populate("author", AUTHOR_FIELDS);

  return sendSuccess(res, { message: "Comment updated", data: { comment } });
}

/**
 * DELETE /tasks/:taskId/comments/:commentId
 * Silə bilər: şərhin müəllifi VƏ YA layihənin owner/manager-i, admin.
 * (Moderasiya: idarəçi uyğunsuz şərhi silə bilər, amma redaktə edə bilməz.)
 * Qeyd: burada assertProjectActive yoxdur — arxivləşmiş layihədə də silmək olar.
 */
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
