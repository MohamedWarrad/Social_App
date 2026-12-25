import { z } from "zod";
import { LanguageEnum } from "../../common/enum/security.token.enum";
import { generalValidationFields } from "../../common/utils/validation";

// create comment
export const createComment = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        postId: generalValidationFields.id(lang),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        content: z.string().min(5).max(50000).optional(),
      }),
      files: z.array(generalValidationFields.file(lang).optional()).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body?.content && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Content is required",
        });
      }

      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

// reply comment
export const replyComment = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        commentId: generalValidationFields.id(lang),
        postId: generalValidationFields.id(lang),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        content: z.string().min(5).max(50000).optional(),
      }),
      files: z.array(generalValidationFields.file(lang).optional()).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body?.content && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Content is required",
        });
      }

      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

// get post comments
export const getPostComments = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
  });
};

// get single comment
export const getSingleComment = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
  });
};

// update comment
export const updateComment = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      content: z.string().min(5).max(50000),
    }),
  });
};
