import mongoose, { HydratedDocument } from "mongoose";

import { IPost, IReaction } from "../../common/interface/post.interface";
import { PrivacyEnum, EmojiEnum } from "../../common/enum/post.enum";

export const reactionSchema = new mongoose.Schema<IReaction>(
  {
    createBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    emoji: { type: Number, enum: EmojiEnum, default: EmojiEnum.LIKE },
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

const postSchema = new mongoose.Schema<IPost>(
  {
    folderId: { type: Number, required: true },
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    allowShare: Boolean,
    attachments: [String],
    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    createBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reactions: [reactionSchema],
    privacy: { type: Number, enum: PrivacyEnum, default: PrivacyEnum.PUBLIC },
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

postSchema.virtual("comments", {
  localField: "_id",
  foreignField: "postId",
  ref: "Comment",
  justOne: true,
});

export const PostModel = mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);

export type HPost = HydratedDocument<IPost>;
