import { DatabaseRepository } from "./base.repository";
import { IFriendRequest } from "../interface/friendRequest.interface";
import { FriendRequestModel } from "../../DB/models/friendRequest.model";

export class FriendRequestRepository extends DatabaseRepository<IFriendRequest> {
  constructor() {
    super(FriendRequestModel);
  }
}
