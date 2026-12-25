import { IUser } from "../../common/interface/user.interface";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/models/user.model";
import { UserRepository } from "./../../common/repository/user.repository";
import { cacheService, CacheService } from "../../common/service/cache.service";
import { tokenService, TokenService } from "../../common/service/token.service";
import { FriendRequestRepository } from "../../common/repository/FriendRequest.repository";
import { IFriendRequest } from "../../common/interface/friendRequest.interface";
import { FriendRequestEnum } from "../../common/enum/user.enum";
import { PostRepository } from "../../common/repository/post.repository";
import { CreatePostDto, DeletePostDto, ListDto, ReactDto, UpdatePostDto } from "./dto/post.dto";
import { BadRequestException, NotFoundException } from "../../common/exception/domain.exception";
import { createOtpNumber } from "../../common/utils/otp";
import { IPost } from "../../common/interface/post.interface";
import { toObjectId } from "../../common/utils/objectId";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { IPaginate } from "../../common/interface/paginate.interface";
import { PrivacyEnum } from "../../common/enum/post.enum";
import { HPost } from "../../DB/models/post.model";

export class PostService {
  private userRepository: UserRepository;
  private postRepository: PostRepository;
  private friendRequestRepository: FriendRequestRepository;
  private cacheService: CacheService;
  private tokenService: TokenService;
  private readonly cloudService: CloudService;
  constructor() {
    this.cloudService = cloudService;

    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
    this.cacheService = cacheService;
    this.tokenService = tokenService;
    this.friendRequestRepository = new FriendRequestRepository();
  }

  getPrivacy(user: HUser) {
    return {
      $or: [
        { privacy: PrivacyEnum.PUBLIC },
        { privacy: PrivacyEnum.ONLY_ME, createBy: user._id },
        { privacy: PrivacyEnum.FRIENDS, createBy: { $in: [user._id, ...user.friends] } },
      ],
    };
  }

  async getPost(postId: string, user: HUser): Promise<HPost> {
    const post = await this.postRepository.findOne({ filter: { _id: postId, ...this.getPrivacy(user) } });
    if (!post) throw new NotFoundException("Invalid post");
    return post;
  }

  // create post
  async create({ content, allowShare, privacy, mentions }: CreatePostDto["body"], user: HUser, files: IFile[] = []): Promise<IPost> {
    const folderId = createOtpNumber();
    let attachments: string[] = [];
    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length) {
      throw new NotFoundException("Some of mentioned account not exist");
    }

    // if (files?.length) {
    //   attachments = await this.cloudService.uploadAssets({ files, path: `Post/${folderId}` });
    // }

    if (files?.length) {
      attachments = files.map((file) => `/${file.path.replace(/\\/g, "/")}`);
    }

    const post = await this.postRepository.createOne({
      data: {
        folderId,
        content,
        attachments,
        allowShare,
        createBy: user._id,
        privacy,
        mentions,
      },
    });

    return post;
  }

  // update post
  async update(
    { postId }: UpdatePostDto["params"],
    { content, allowShare, privacy, mentions, removeAttachments = [], removeMentions = [] }: UpdatePostDto["body"],
    user: HUser,
    files: IFile[] = [],
  ): Promise<IPost> {
    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length) {
      throw new NotFoundException("Some of mentioned account not exist");
    }

    const post = await this.postRepository.findOne({
      filter: { _id: postId, createBy: user._id },
    });

    if (!post) throw new NotFoundException("Invalid postId");

    removeAttachments = removeAttachments.filter((ele) => post.attachments.includes(ele));
    const postAttachmentsLength = post.attachments.length + files.length - removeAttachments.length;
    if (postAttachmentsLength > 3) {
      throw new BadRequestException("post cannot hold more than 3 files");
    }

    const postContent = content ?? post.content;

    if (!postContent?.length && postAttachmentsLength < 1) {
      throw new BadRequestException("post cannot be empty");
    }

    let newAttachments: string[] = [];
    if (files?.length) {
      newAttachments = files.map((file) => `/${file.path.replace(/\\/g, "/")}`);
    }
    // if(files.length){
    //   newAttachments = await this.cloudService.uploadAssets({files, path: `Post/${post.folderId}`})
    // }

    const uPost = await this.postRepository.findOneAndUpdate({
      filter: { _id: postId, createBy: user._id },
      update: [
        {
          $set: {
            content: postContent,
            allowShare: allowShare ?? post.allowShare,
            privacy: privacy ?? post.privacy,

            mentions: {
              $setUnion: [
                {
                  $setDifference: ["$mentions", removeMentions.map((ele) => toObjectId(ele))],
                },
                mentions?.map((ele) => toObjectId(ele)),
              ],
            },

            attachments: {
              $setUnion: [
                {
                  $setDifference: ["$attachments", removeAttachments],
                },
                newAttachments,
              ],
            },
          },
        },
      ],
    });

    // if (!uPost) {
    //   if (newAttachments?.length) {
    //     await this.cloudService.deleteAssets({ Keys: newAttachments });
    //   }
    //   throw new NotFoundException("Invalid post");
    // }
    // if (removeAttachments?.length) {
    //   await this.cloudService.deleteAssets({ Keys: removeAttachments });
    // }

    const deleteLocalAssets = async (paths: string[]) => {
      await Promise.all(paths.map((file) => rm(resolve(file.replace(/^\/+/, "")), { force: true })));
    };

    if (!uPost) {
      if (newAttachments?.length) {
        await deleteLocalAssets(newAttachments);
      }

      throw new NotFoundException("Invalid post");
    }

    if (removeAttachments?.length) {
      await deleteLocalAssets(removeAttachments);
    }

    return uPost;
  }

  // list all posts
  async list({ limit, page, search }: ListDto["query"], user: HUser): Promise<IPaginate<IPost>> {
    return await this.postRepository.paginate({
      filter: {
        ...this.getPrivacy(user),
      },
      options: {
        populate: [
          {
            path: "comments",
            match: { commentId: { $exists: false } },
            populate: [{ path: "replies", populate: [{ path: "replies" }] }],
          },
        ],
      },
      page,
      limit,
    });
  }

  // delete post
  async deletePost({ postId }: DeletePostDto["params"], user: HUser): Promise<boolean> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        createBy: user._id,
      },
    });

    if (!post) {
      throw new NotFoundException("Invalid post");
    }

    await post.deleteOne();

    if (post.attachments?.length) {
      await Promise.all(post.attachments.map((file) => rm(resolve(file.replace(/^\/+/, "")), { force: true })));
    }

    return true;
  }

  // react
  async react(user: HUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        ...this.getPrivacy(user),
      },
      update: [
        {
          $set: {
            reactions: {
              $let: {
                vars: {
                  userReactions: {
                    $filter: {
                      input: "$reactions",
                      as: "item",
                      cond: {
                        $eq: ["$$item.createBy", user._id],
                      },
                    },
                  },
                },

                in: {
                  // Check if user already reacted
                  $cond: [
                    { $gt: [{ $size: "$$userReactions" }, 0] },

                    // If reaction exists
                    {
                      $cond: [
                        {
                          $eq: [{ $first: "$$userReactions.emoji" }, emoji],
                        },

                        // If same emoji: remove reaction
                        {
                          $filter: {
                            input: "$reactions",
                            as: "item",
                            cond: {
                              $ne: ["$$item.createBy", user._id],
                            },
                          },
                        },

                        // If different emoji: update reaction
                        {
                          $map: {
                            input: "$reactions",
                            as: "item",
                            in: {
                              $cond: [
                                {
                                  $eq: ["$$item.createBy", user._id],
                                },
                                {
                                  $mergeObjects: [
                                    "$$item",
                                    {
                                      emoji,
                                      updatedAt: "$$NOW",
                                    },
                                  ],
                                },
                                "$$item",
                              ],
                            },
                          },
                        },
                      ],
                    },

                    // If no reaction exists: add new reaction
                    {
                      $concatArrays: [
                        "$reactions",
                        [
                          {
                            createBy: user._id,
                            emoji,
                            createdAt: "$$NOW",
                            updatedAt: "$$NOW",
                          },
                        ],
                      ],
                    },
                  ],
                },
              },
            },
          },
        },
      ],
    });

    if (!post) throw new NotFoundException("Fail to find this post");

    return post;
  }

  // react
  // async react(user: HUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
  //   const post = await this.postRepository.findOne({
  //     filter: { _id: postId, ...this.getPrivacy(user) },
  //   });

  //   if (!post) throw new NotFoundException("Fail to find this post");
  //   let extraFilter = {};
  //   let update = {};
  //   let isMatch = false;
  //   for (const reaction of post.reactions || []) {
  //     if (reaction.createBy.toString() == user._id.toString()) {
  //       if (reaction.emoji == emoji) {
  //         extraFilter = { "reactions.createBy": user._id, "reactions.emoji": emoji };
  //         update = { $pull: { reactions: { createBy: user._id } } };
  //       } else {
  //         extraFilter = { "reactions.createBy": user._id, "reactions.emoji": { $ne: emoji } };
  //         update = { "reactions.$.emoji": emoji };
  //       }
  //       isMatch = true;
  //       break;
  //     }
  //   }

  //   if (!isMatch) {
  //     extraFilter = { "reactions.createBy": { $ne: user._id } };
  //     update = {
  //       $addToSet: {
  //         reactions: { createBy: user._id, emoji },
  //       },
  //     };
  //   }

  //   const uP = await this.postRepository.findOneAndUpdate({
  //     update,
  //     filter: {
  //       _id: postId,
  //       ...this.getPrivacy(user),
  //       ...extraFilter,
  //     },
  //   });

  //   if (!uP) throw new NotFoundException("Fail to find this post");

  //   return uP.toJSON();
  // }

  // // react
  // async react(user: HUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
  //   const post = await this.postRepository.findOneAndUpdate({
  //     filter: { _id: postId, "reactions.createBy": { $ne: user._id }, ...this.getPrivacy(user) },
  //     update: { $addToSet: { reactions: { createBy: user._id, emoji } } },
  //   });

  //   if (!post) throw new NotFoundException("Fail to find this post");

  //   return post.toJSON();
  // }

  async removeReact(user: HUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: { _id: postId, ...this.getPrivacy(user), "reactions.createBy": user._id, "reactions.emoji": emoji },
      update: { $pull: { reactions: { createBy: user._id } } },
    });

    if (!post) throw new NotFoundException("Fail to find this post");

    return post.toJSON();
  }

  // changeReact
  async changeReact(user: HUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: { _id: postId, ...this.getPrivacy(user), "reactions.createBy": user._id, "reactions.emoji": { $ne: emoji } },
      update: { "reactions.$.emoji": emoji },
    });

    if (!post) throw new NotFoundException("Fail to find this post");

    return post.toJSON();
  }
}

export const postService = new PostService();
