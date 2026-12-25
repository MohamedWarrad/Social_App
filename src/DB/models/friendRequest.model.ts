import mongoose, { HydratedDocument } from "mongoose";
import { IFriendRequest } from "../../common/interface/friendRequest.interface";
import { FriendRequestEnum } from "../../common/enum/user.enum";

const friendRequestSchema = new mongoose.Schema<IFriendRequest>(
  {
    note: { type: String, minlength: 5, maxlength: 5000 },
    senderId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    status: { type: Number, enum: FriendRequestEnum, default: FriendRequestEnum.PENDING },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    autoIndex: true,
  },
);

export const FriendRequestModel = mongoose.models.FriendRequest || mongoose.model<IFriendRequest>("FriendRequest", friendRequestSchema);

export type HFriendRequest = HydratedDocument<IFriendRequest>;
