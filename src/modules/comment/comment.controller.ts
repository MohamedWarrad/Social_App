import { NextFunction, Request, Response, Router } from "express";
import { responseFormatter } from "../../middleware/response.middleware";
import { authentication } from "../../middleware/authentication.middleware";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { fileValidation, localFileUpload } from "../../common/utils/multer/local.multer";
import { IFile } from "../../common/types/multer.types";
import { IResponse } from "../../common/interface/response.interface";
import { validation } from "../../middleware/validation.middleware";
import * as commentValidators from "./comment.validation";
import { commentService } from "./comment.service";
import { IComment } from "../../common/interface/comment.interface";
import { GetPostCommentsDto, GetSingleCommentDto, UpdateCommentDto } from "./dto/comment.dto";

const commentRouter = Router({ strict: true, caseSensitive: true });

// create comment
commentRouter.post(
  "/",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    customPath: "Post/comments",
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(commentValidators.createComment),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
    const data = await commentService.create(req.validate.body, req.user, req.files as IFile[]);
    return { status: 201, data };
  }),
);

// reply comment
commentRouter.post(
  "/reply",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    customPath: "Post/comments/reply",
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(commentValidators.replyComment),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
    const data = await commentService.reply(req.validate.body, req.user, req.files as IFile[]);
    return { status: 201, data };
  }),
);

// get post comments
commentRouter.get(
  "/post/:postId",
  authentication(),
  validation(commentValidators.getPostComments),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await commentService.getPostComments(req.params as GetPostCommentsDto["params"], req.user);

    return { data };
  }),
);

// get single comment
commentRouter.get(
  "/:commentId",
  authentication(),
  validation(commentValidators.getSingleComment),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await commentService.getSingleComment(req.params as GetSingleCommentDto["params"], req.user);

    return { data };
  }),
);

// update comment
commentRouter.patch(
  "/:commentId",
  authentication(),
  validation(commentValidators.updateComment),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await commentService.update(req.params as UpdateCommentDto["params"], req.validate.body, req.user);

    return { data };
  }),
);

export default commentRouter;
