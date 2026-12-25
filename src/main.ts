import express from "express";
import authRouter from "./modules/auth/auth.controller";
import { globalErrorHandling } from "./middleware/global.error.middleware";
import { ORIGINS, PORT } from "./config/env.config";
import bootstrapDB from "./DB/connection.db";
import userRouter from "./modules/user/user.controller";
import { HUser, UserModel } from "./DB/models/user.model";
import { ProviderEnum } from "./common/enum/user.enum";
import { UserRepository } from "./common/repository/user.repository";
import { cloudService } from "./common/service/cloud.service";
import cors from "cors";

import { promisify } from "node:util";
import { pipeline } from "node:stream";
import { notificationService } from "./common/service/notification.service";
import postRouter from "./modules/post/post.controller";
import commentRouter from "./modules/comment/comment.controller";
const s3ResponsePipe = promisify(pipeline);

const app: express.Application = express();

bootstrapDB(app, PORT);

// cors origins options
let corsOptions = {
  origin: function (origin: string, callback: Function) {
    if (!ORIGINS.includes(origin)) {
      callback(new Error("Unauthorized origins", { cause: { status: 401 } }), ORIGINS);
    } else {
      callback(null, ORIGINS);
    }
  },
};

app.use(cors(), express.json());

app.use("/assets", express.static("./assets"));

app.use("/auth", authRouter);
app.use("/user", userRouter);
app.use("/post", postRouter);
app.use("/comment", commentRouter);

app.all("/uploads/pre-signed/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const Key = (req.params.path as string[]).join("/");
  const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false"; filename?: string };
  const url = await cloudService.createPreSignedFetchAssetLink({ Key, download, filename });

  return res.status(200).json({ message: "Done", url });
});

app.all("/uploads/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const Key = (req.params.path as string[]).join("/");
  const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false"; filename?: string };
  const { Body } = await cloudService.getAsset({ Key });

  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  if (download == "true") {
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  }

  return await s3ResponsePipe(Body as NodeJS.ReadableStream, res);
});

app.all("/", async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
  return res.status(200).json({ message: "Done" });
});

app.post("/send-notification", async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
  const token = req.body.token;

  await notificationService.sendNotification({
    token,
    notification: {
      title: "TEST8000",
      body: "Lorem 10020",
    },
  });

  console.log({ token });
  return res.status(200).json({ message: "Done" });
});

app.use(globalErrorHandling);

// async function test() {
//   // const user = new UserModel({
//   //   extra: { name: "ALI" },
//   //   firstName: "LOL",
//   //   lastName: "LOL_LOL",
//   //   email: `${Date.now()}@gmail.com`,
//   //   password: "pass1124",
//   //   phone: "0114426767",
//   // });

//   // await user.save();
//   // user.password = "123";
//   // // user.extra.name = "mai";
//   // user.extra = { name: "Omar" };
//   // await user.save();

//   // const user = await UserModel.findOne({extra: {$exists: true}})

//   const userModel = new UserRepository();

//   const user = (await userModel.findOne({
//     filter: {
//       paranoid: false,
//     },
//     // projection: { "extra.name": 1 },
//   })) as HUser;
//   console.log(user);
// }

// test();
