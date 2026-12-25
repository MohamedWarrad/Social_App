import { PostService, postService } from "./../post/post.service";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/models/user.model";
import { UserRepository } from "./../../common/repository/user.repository";
import { PostRepository } from "../../common/repository/post.repository";
import { CreateCommentDto, GetPostCommentsDto, GetSingleCommentDto, ReplyCommentDto, UpdateCommentDto } from "./dto/comment.dto";
import { NotFoundException } from "../../common/exception/domain.exception";
import { createOtpNumber } from "../../common/utils/otp";
import { CommentRepository } from "../../common/repository/comment.repository";
import { IComment } from "../../common/interface/comment.interface";

export class CommentService {
  private postService: PostService;
  private userRepository: UserRepository;
  private commentRepository: CommentRepository;
  private postRepository: PostRepository;
  private readonly cloudService: CloudService;
  constructor() {
    this.cloudService = cloudService;

    this.postService = postService;

    this.commentRepository = new CommentRepository();
    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
  }

  // create comment
  async create({ postId, content, mentions }: CreateCommentDto["body"], user: HUser, files: IFile[] = []): Promise<IComment> {
    const post = await this.postService.getPost(postId, user);

    const folderId = createOtpNumber();
    let attachments: string[] = [];
    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length) {
      throw new NotFoundException("Some of mentioned account not exist");
    }

    if (files?.length) {
      attachments = files.map((file) => `/${file.path.replace(/\\/g, "/")}`);
    }

    const comment = await this.commentRepository.createOne({
      data: {
        postId,
        folderId,
        content,
        attachments,
        // attachments: await this.cloudService.uploadAssets({files, path: `Post/${post.folderId}/Comment/${folderId}`}),
        createBy: user._id,
        mentions,
      },
    });

    return comment.toJSON();
  }

  // create reply
  async reply({ commentId, postId, content, mentions }: ReplyCommentDto["body"], user: HUser, files: IFile[] = []): Promise<IComment> {
    const parentComment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
      },
      options: {
        populate: [{ path: "postId", match: { ...this.postService.getPrivacy(user) } }],
      },
    });

    if (!parentComment?.postId) throw new NotFoundException("Fail to find matching comment");

    const folderId = createOtpNumber();
    let attachments: string[] = [];
    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length) {
      throw new NotFoundException("Some of mentioned account not exist");
    }

    if (files?.length) {
      attachments = files.map((file) => `/${file.path.replace(/\\/g, "/")}`);
    }

    const comment = await this.commentRepository.createOne({
      data: {
        commentId,
        postId,
        folderId,
        content,
        attachments,
        // attachments: await this.cloudService.uploadAssets({files, path: `Post/${postId.toString()}/Comments/${parentComment.folderId}`}),
        createBy: user._id,
        mentions,
      },
    });

    return comment.toJSON();
  }

  // get post comments
  async getPostComments({ postId }: GetPostCommentsDto["params"], user: HUser): Promise<IComment[]> {
    await this.postService.getPost(postId, user);

    const comments = await this.commentRepository.find({
      filter: {
        postId,
        commentId: { $exists: false },
      },
      options: {
        populate: [
          {
            path: "replies",
            populate: [{ path: "replies" }],
          },
        ],
      },
    });

    return comments.map((comment) => comment.toJSON());
  }

  // get single comment
  async getSingleComment({ commentId }: GetSingleCommentDto["params"], user: HUser): Promise<IComment> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
      },
      options: {
        populate: [
          {
            path: "replies",
            populate: [{ path: "replies" }],
          },
        ],
      },
    });

    if (!comment) {
      throw new NotFoundException("Invalid comment");
    }

    await this.postService.getPost(String(comment.postId), user);

    return comment.toJSON();
  }

  // update comment
  async update({ commentId }: UpdateCommentDto["params"], { content }: UpdateCommentDto["body"], user: HUser): Promise<IComment> {
    const comment = await this.commentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
        createBy: user._id,
      },
      update: {
        content,
      },
    });

    if (!comment) {
      throw new NotFoundException("Invalid comment or you are not the owner");
    }

    return comment.toJSON();
  }
}

export const commentService = new CommentService();
