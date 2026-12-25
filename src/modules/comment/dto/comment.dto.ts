import { z } from "zod";
import { createComment, getPostComments, getSingleComment, replyComment, updateComment } from "../comment.validation";

export type CreateCommentDto = z.infer<ReturnType<typeof createComment>>;
export type ReplyCommentDto = z.infer<ReturnType<typeof replyComment>>;
export type GetPostCommentsDto = z.infer<ReturnType<typeof getPostComments>>;
export type GetSingleCommentDto = z.infer<ReturnType<typeof getSingleComment>>;
export type UpdateCommentDto = z.infer<ReturnType<typeof updateComment>>;
