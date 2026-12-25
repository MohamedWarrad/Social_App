import { z } from "zod";
import { LanguageEnum } from "../../common/enum/security.token.enum";
import { generalValidationFields } from "../../common/utils/validation";

// login schema
export const loginSchema = (lang: LanguageEnum) => {
  return z.strictObject({
    email: generalValidationFields.email(lang),
    password: generalValidationFields.password(lang),
    FCM: z.string().optional(),
  });
};

// login
export const login = (lang: LanguageEnum) => {
  return z.object({
    body: loginSchema(lang),
    // query: z.strictObject({
    //   lang: z.enum(["ar", "en"]).default("ar"),
    //   // darkMood: z.coerce.boolean(),
    //   // darkMood: z.stringbool({
    //   //   truthy: ["true", "1", "yes"],
    //   //   falsy: ["false", "0", "no"],
    //   // }),
    //   extra: z.literal("25"),
    // }),
  });
};

// signup schema
export const signup = (lang: LanguageEnum) => {
  return z.object({
    body: loginSchema(lang)
      .safeExtend({
        username: generalValidationFields.username(lang),
        phone: generalValidationFields.phone(lang),
        confirmPassword: generalValidationFields.password(lang),
      })
      .superRefine((data, ctx) => {
        // console.log({ data, ctx });

        generalValidationFields.matchFields({
          original: "password",
          copy: "confirmPassword",
          data,
          ctx,
          lang,
        });

        if (!data.username.includes(" ")) {
          ctx.addIssue({
            code: "custom",
            path: ["username"],
            message: "username must contain 2 parts",
          });
        }
      }),
  });
};

// confirm Email
export const confirmEmail = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidationFields.email(lang),
      otp: generalValidationFields.otp(lang),
    }),
  });
};

// resend confirm Email
export const resendConfirmEmail = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidationFields.email(lang),
    }),
  });
};

// reset Forgot Password
export const resetForgotPassword = (lang: LanguageEnum) => {
  return z.object({
    body: z
      .strictObject({
        email: generalValidationFields.email(lang),
        otp: generalValidationFields.otp(lang),
        password: generalValidationFields.password(lang),
        confirmPassword: generalValidationFields.password(lang),
      })
      .superRefine((data, ctx) => {
        // console.log({ data, ctx });

        generalValidationFields.matchFields({
          original: "password",
          copy: "confirmPassword",
          data,
          ctx,
          lang,
        });
      }),
  });
};

//============================================================================

//   .refine(
//     (data) => {
//       console.log({ data });
//       return data.password == data.confirmPassword;
//     },
//     { message: "password mismatch with confirmation password" },
//   );

// if (data.password !== data.confirmPassword) {
//         ctx.addIssue({
//           code: "custom",
//           path: ["confirmPassword"],
//           message: "password mismatch with confirmation password",
//         });
//       }
