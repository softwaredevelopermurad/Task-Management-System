/**
 * models/Comment.js
 * ------------------------------------------------------------
 * Tapşırığa yazılan şərhlər ("comments" kolleksiyası).
 *
 * Şərhlər tapşırığın içində yox, ayrıca kolleksiyada saxlanılır: bir
 * tapşırığa yüzlərlə şərh yazıla bilər və onları səhifələmək (pagination)
 * lazımdır — massivdə saxlasaydıq, tapşırıq sənədi şişərdi.
 *
 * İcazələr controllers/comment.js-dədir:
 *  - oxumaq/yazmaq: layihənin istənilən üzvü
 *  - redaktə: yalnız müəllif
 *  - silmək: müəllif və ya owner/manager/admin
 */

const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    // Şərhin aid olduğu tapşırıq
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    // Şərhi yazan istifadəçi
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Şərhin mətni (1–2000 simvol)
    content: {
      type: String,
      required: [true, "Comment content is required"],
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    // Son redaktə vaxtı (null → heç redaktə olunmayıb).
    // Frontend bunu "(redaktə edilib)" yazısı göstərmək üçün istifadə edə bilər
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Bir tapşırığın şərhlərini xronoloji sırada çəkmək üçün index:
//   Comment.find({ task }).sort({ createdAt: 1 })
commentSchema.index({ task: 1, createdAt: 1 });

module.exports = mongoose.model("Comment", commentSchema);
