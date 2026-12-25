import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface/comment.interface";
import { reactionSchema } from "./post.model";

const commentSchema = new mongoose.Schema<IComment>(
  {
    commentId: { type: mongoose.Types.ObjectId, ref: "Comment" },
    postId: { type: mongoose.Types.ObjectId, ref: "Post", required: true },
    folderId: { type: Number, required: true },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
      type: String,
      min: 5,
      max: 5000,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    createBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reactions: [reactionSchema],
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    autoIndex: true,
  },
);

commentSchema.virtual("replies", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: true,
});

export const CommentModel = mongoose.models.Comment || mongoose.model<IComment>("Comment", commentSchema);

export type HComment = HydratedDocument<IComment>;
