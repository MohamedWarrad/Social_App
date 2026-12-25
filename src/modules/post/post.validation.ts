import { z } from "zod";
import { LanguageEnum } from "../../common/enum/security.token.enum";
import { generalValidationFields } from "../../common/utils/validation";
import { EmojiEnum, PrivacyEnum } from "../../common/enum/post.enum";

// create post
export const createPost = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        allowShare: z.stringbool({ truthy: ["true"], falsy: ["false"] }).default(true),
        content: z.string().min(5).max(50000).optional(),
        privacy: z.coerce
          .number()
          .pipe(z.union([z.literal(PrivacyEnum.PUBLIC), z.literal(PrivacyEnum.FRIENDS), z.literal(PrivacyEnum.ONLY_ME)]))
          .default(PrivacyEnum.PUBLIC),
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

      // if (!Object.values(PrivacyEnum).includes(data.body.privacy)) {
      //   ctx.addIssue({
      //     code: "custom",
      //     path: ["privacy"],
      //     message: "Invalid privacy",
      //   });
      // }
    });
};

// update post
export const updatePost = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        postId: generalValidationFields.id(lang),
      }),
      body: z.strictObject({
        removeAttachments: z.array(z.string()).min(1).optional(),
        removeMentions: z.array(generalValidationFields.id(lang)).min(1).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        allowShare: z.stringbool({ truthy: ["true"], falsy: ["false"] }).optional(),
        content: z.string().min(5).max(50000).optional(),
        privacy: z.coerce
          .number()
          .pipe(z.union([z.literal(PrivacyEnum.PUBLIC), z.literal(PrivacyEnum.FRIENDS), z.literal(PrivacyEnum.ONLY_ME)]))
          .optional(),
      }),
      files: z.array(generalValidationFields.file(lang).optional()).optional(),
    })
    .superRefine((data, ctx) => {
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }

      if (data.body.removeMentions?.length) {
        data.body.removeMentions = [...new Set(data.body.removeMentions)];
      }

      if (data.body.removeAttachments?.length) {
        data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
      }
    });
};

// list all posts
export const list = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      page: z.coerce.number().min(1),
      limit: z.coerce.number().min(1),
      search: z.string().optional(),
    }),
  });
};

// list all posts
export const react = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),

    body: z.strictObject({
      emoji: z.enum(EmojiEnum).default(EmojiEnum.LIKE),
    }),
  });
};

// get single post
export const getSinglePost = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
  });
};

// delete post
export const deletePost = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
  });
};
