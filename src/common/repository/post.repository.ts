import { DatabaseRepository } from "./base.repository";
import { IPost } from "../interface/post.interface";
import { PostModel } from "../../DB/models/post.model";

export class PostRepository extends DatabaseRepository<IPost> {
  constructor() {
    super(PostModel);
  }
}
