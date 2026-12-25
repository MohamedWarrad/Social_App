import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { PrivacyEnum, EmojiEnum } from "../enum/post.enum";

export interface IReaction {
  createBy: mongoose.Types.ObjectId | IUser;
  emoji: EmojiEnum;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPost {
  folderId: number;
  createBy: mongoose.Types.ObjectId | IUser;

  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  sharedBy?: mongoose.Types.ObjectId[] | IUser[];
  allowShare: boolean;
  reactions?: IReaction[];
  privacy: PrivacyEnum;

  createdAt?: Date;
  updatedAt?: Date;
}
