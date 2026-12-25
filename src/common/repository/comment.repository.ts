import { DatabaseRepository } from "./base.repository";
import { IComment } from "../interface/comment.interface";
import { CommentModel } from "../../DB/models/comment.model";

export class CommentRepository extends DatabaseRepository<IComment> {
  constructor() {
    super(CommentModel);
  }
}
