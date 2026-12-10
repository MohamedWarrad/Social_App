// export interface ISignupDto {
//   username: string;
//   email: string;
//   password: string;
//   confirmPassword: string;
//   phone: string;
// }

import { z } from "zod";
import { confirmEmail, login, resendConfirmEmail, signup } from "../auth.validation";

export type SignupDto = z.infer<ReturnType<typeof signup>>;
export type ConfirmEmailDto = z.infer<ReturnType<typeof confirmEmail>>["body"];
export type ResendConfirmEmailDto = z.infer<ReturnType<typeof resendConfirmEmail>>["body"];
export type LoginDto = z.infer<ReturnType<typeof login>>["body"];
