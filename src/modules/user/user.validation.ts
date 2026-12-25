import { z } from "zod";
import { LanguageEnum } from "../../common/enum/security.token.enum";
import { generalValidationFields } from "../../common/utils/validation";

// sendFriendRequest
export const sendFriendRequest = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      receiverId: generalValidationFields.id(lang),
      note: z.string().optional(),
    }),
  });
};

// acceptFriendRequest
export const acceptFriendRequest = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      friendRequestId: generalValidationFields.id(lang),
    }),
  });
};
