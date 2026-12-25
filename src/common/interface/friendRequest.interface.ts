import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { FriendRequestEnum } from "../enum/user.enum";

export interface IFriendRequest {
  senderId: mongoose.Types.ObjectId | IUser;
  receiverId: mongoose.Types.ObjectId | IUser;
  note?: string;
  createdAt?: Date;
  updatedAt?: Date;
  status: FriendRequestEnum;
}
