import { NextFunction, Request, Response, Router } from "express";
import { userService } from "./user.service";
import { responseFormatter } from "../../middleware/response.middleware";
import { authentication } from "../../middleware/authentication.middleware";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { fileValidation, localFileUpload } from "../../common/utils/multer/local.multer";
import { StorageApproachEnum } from "../../common/enum/multer.enum";
import { IFile } from "../../common/types/multer.types";
import { IResponse } from "../../common/interface/response.interface";
import { IUser } from "../../common/interface/user.interface";
import { TokenTypeEnum } from "../../common/enum/security.token.enum";
import { ILoginResponse } from "../auth/entities/auth.entities";
import { getIssuer } from "../../common/utils/issuer";
import { validation } from "../../middleware/validation.middleware";
import * as userValidators from "./user.validation";
import { IFriendRequest } from "../../common/interface/friendRequest.interface";
import { AcceptFriendRequestDto } from "./dto/user.dto";

const userRouter = Router({ strict: true, caseSensitive: true });

// profile
userRouter.get(
  "/profile",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    return { data: req.user };
  }),
);

// profile-image
userRouter.patch(
  "/profile-image",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<string>> => {
    const url = await userService.profileImage(req.body, req.user);
    return { data: url };
  }),
);

// // profile-image
// userRouter.patch(
//   "/profile-image",
//   authentication(),
//   uploadMiddleware({
//     multerMiddleware: localFileUpload({}).single("attachment"),
//     customPath: "User",
//     validation: fileValidation.image,
//   }),
//   responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
//     const account = await userService.profileImage(req.file as IFile, req.user);
//     return { data: account };
//   }),
// );

// profile-cover-image
userRouter.patch(
  "/profile-cover-image",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    customPath: "User",
    validation: fileValidation.image,
  }),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
    const account = await userService.profileCoverImages(req.files as IFile[], req.user);
    return { data: account };
  }),
);

// rotate token
userRouter.post(
  "/rotate-token",
  authentication(TokenTypeEnum.REFRESH),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.rotateToken(req.payload, req.user, getIssuer(req));
    return data;
  }),
);

// logout
userRouter.post(
  "/logout",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.logout(req.payload, req.user, req.body);
    return data;
  }),
);

// send friend request
userRouter.post(
  "/send-friend-request",
  authentication(),
  validation(userValidators.sendFriendRequest),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
    const request = await userService.sendFriendRequest(req.body, req.user);
    return { data: request };
  }),
);

// accept friend request
userRouter.patch(
  "/accept-friend-request/:friendRequestId",
  authentication(),
  validation(userValidators.acceptFriendRequest),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
    const request = await userService.acceptFriendRequest(req.params as AcceptFriendRequestDto, req.user);
    return { data: request };
  }),
);

// cancel friend request
userRouter.patch(
  "/cancel-friend-request/:friendRequestId",
  authentication(),
  validation(userValidators.acceptFriendRequest),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
    const request = await userService.cancelFriendRequest(req.params as AcceptFriendRequestDto, req.user);
    return { data: request };
  }),
);

export default userRouter;
