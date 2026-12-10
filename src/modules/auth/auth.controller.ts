import { NextFunction, Request, Response, Router, type Router as RouterType } from "express";
import authService from "./auth.service";
import { responseFormatter } from "../../middleware/response.middleware";
import { IResponse } from "../../common/interface/response.interface";
import { IUser } from "../../common/interface/user.interface";
import { validation } from "../../middleware/validation.middleware";
import * as authValidators from "./auth.validation";
import { getIssuer } from "../../common/utils/issuer";
import { ILoginResponse, ISignupWithGmailResponse } from "./entities/auth.entities";
const authRouter: RouterType = Router({ strict: true, caseSensitive: true });

// signup-with-gmail
authRouter.post(
  "/signup-with-gmail",
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<ILoginResponse>> => {
    const { data, status } = await authService.signupWithGmail(req.body, getIssuer(req));
    return { data, status };
  }),
);

// signup
authRouter.post(
  "/signup",
  validation(authValidators.signup),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
    const data = await authService.signup(req.validate.body);
    return { status: 201, data };
  }),
);

// Confirm Email
authRouter.patch(
  "/confirm-email",
  validation(authValidators.confirmEmail),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await authService.confirmEmail(req.body);
    return {
      status: 200,
      message: "Email confirmed successfully",
    };
  }),
);

// resend Confirm Email
authRouter.patch(
  "/resend-confirm-email",
  validation(authValidators.resendConfirmEmail),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await authService.resendConfirmEmail(req.body);
    return {
      status: 200,
      message: "Confirmation email sent successfully",
    };
  }),
);

// login
authRouter.post(
  "/login",
  validation(authValidators.login),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<ILoginResponse>> => {
    const data = await authService.login(req.validate.body, getIssuer(req));
    return { status: 201, data };
  }),
);

// request forgot password code
authRouter.post(
  "/request-forgot-password-code",
  validation(authValidators.resendConfirmEmail),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await authService.requestForgotPasswordCode(req.body);
    return { status: 201, data };
  }),
);

// verify Forgot Password Code
authRouter.post(
  "/verify-forgot-password",
  validation(authValidators.confirmEmail),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await authService.verifyForgotPasswordCode(req.body);
    return { status: 200, data };
  }),
);

// reset Forgot Password Code
authRouter.patch(
  "/reset-forgot-password",
  validation(authValidators.resetForgotPassword),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await authService.resetForgotPassword(req.body);
    return { status: 200, data };
  }),
);

export default authRouter;
