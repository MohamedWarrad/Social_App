import { NextFunction, Request, Response, Router } from "express";
import { responseFormatter } from "../../middleware/response.middleware";
import { authentication } from "../../middleware/authentication.middleware";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { fileValidation, localFileUpload } from "../../common/utils/multer/local.multer";
import { IFile } from "../../common/types/multer.types";
import { IResponse } from "../../common/interface/response.interface";
import { validation } from "../../middleware/validation.middleware";
import * as postValidators from "./post.validation";
import { postService } from "./post.service";
import { IPost } from "../../common/interface/post.interface";
import { DeletePostDto, GetSinglePostDto, ListDto, ReactDto, UpdatePostDto } from "./dto/post.dto";
import { IPaginate } from "../../common/interface/paginate.interface";

const postRouter = Router({ strict: true, caseSensitive: true });

// create post
postRouter.post(
  "/",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    customPath: "Post",
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(postValidators.createPost),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const post = await postService.create(req.validate.body, req.user, req.files as IFile[]);
    return { data: post };
  }),
);

// update post
postRouter.patch(
  "/:postId",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    customPath: "Post",
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(postValidators.updatePost),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const post = await postService.update(req.params as UpdatePostDto["params"], req.validate.body, req.user, req.files as IFile[]);
    return { data: post };
  }),
);

// list all posts
postRouter.get(
  "/",
  authentication(),
  validation(postValidators.list),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IPost>>> => {
    const data = await postService.list(req.validate.query as ListDto["query"], req.user);
    return { data };
  }),
);

// get single post
postRouter.get(
  "/:postId",
  authentication(),
  validation(postValidators.getSinglePost),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const { postId } = req.params as GetSinglePostDto["params"];

    const post = await postService.getPost(postId, req.user);
    return { data: post };
  }),
);

// delete post
postRouter.delete(
  "/:postId",
  authentication(),
  validation(postValidators.deletePost),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<boolean>> => {
    const deleted = await postService.deletePost(req.params as DeletePostDto["params"], req.user);

    return { data: deleted };
  }),
);

// add react
postRouter.patch(
  "/:postId/react",
  authentication(),
  validation(postValidators.react),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.react(req.user, req.params as ReactDto["params"], req.validate.body);
    return { data };
  }),
);

// change react
postRouter.patch(
  "/:postId/change-react",
  authentication(),
  validation(postValidators.react),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.changeReact(req.user, req.params as ReactDto["params"], req.validate.body);
    return { data };
  }),
);

// remove react
postRouter.delete(
  "/:postId/react",
  authentication(),
  validation(postValidators.react),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.removeReact(req.user, req.params as ReactDto["params"], req.validate.body);
    return { data };
  }),
);

export default postRouter;
