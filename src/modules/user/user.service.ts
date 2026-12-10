import { IUser } from "../../common/interface/user.interface";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/models/user.model";
import { UserRepository } from "./../../common/repository/user.repository";
import { cacheService, CacheService } from "../../common/service/cache.service";
import { JwtPayloadType, tokenService, TokenService } from "../../common/service/token.service";
import { ACCESS_TOKEN_EXPIRES_IN } from "../../config/env.config";
import { ConflictRequestException } from "../../common/exception/domain.exception";
import { LogoutEnum } from "../../common/enum/security.token.enum";

export class UserService {
  private userRepository: UserRepository;
  private cacheService: CacheService;
  private tokenService: TokenService;
  private readonly cloudService: CloudService;
  constructor() {
    this.cloudService = cloudService;

    this.userRepository = new UserRepository();
    this.cacheService = cacheService;
    this.tokenService = tokenService;
  }

  // PreSigned upload => Profile image
  async profileImage({ ContentType, Originalname }: { ContentType: string; Originalname: string }, user: HUser): Promise<string> {
    const { Key, url } = await this.cloudService.createPreSignedUploadAssetLink({
      Originalname,
      ContentType,
      path: `User/${user._id.toString()}/profile`,
    });
    // user.image = Key as string;
    // await user.save();
    return url;
  }

  // async profileImage(file: IFile, user: HUser): Promise<IUser> {
  //   const oldImage = user.image;
  //   const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/profile` });
  //   user.image = Key as string;
  //   await user.save();
  //   if (oldImage?.length) {
  //     await this.cloudService.deleteAsset({ Key: oldImage });
  //   }
  //   await this.cloudService.deleteFolderByPrefix({ Prefix: `User/${user._id.toString()}` });
  //   return user.toJSON();
  // }

  async profileCoverImages(files: IFile[], user: HUser): Promise<IUser> {
    const oldCover = user.coverImage || [];
    user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/profile/cover` });
    await user.save();
    if (oldCover?.length) {
      await this.cloudService.deleteAssets({ Keys: oldCover });
    }
    return user.toJSON();
  }

  // rotate token
  async rotateToken(payload: JwtPayloadType, user: HUser, issuer: string) {
    const accessExpiresIn = (payload.iat + ACCESS_TOKEN_EXPIRES_IN) * 1000;
    const currentTime = Date.now() + 5 * 60000;
    if (currentTime < accessExpiresIn) {
      throw new ConflictRequestException("Sorry we cannot create new login credintials while current access token stile within valid time range");
    }
    const data = await this.tokenService.createLoginCredentials({ user, issuer });
    await this.tokenService.createRevokeToken({ payload });
    return data;
  }

  // logout
  async logout(payload: JwtPayloadType, user: HUser, { action = LogoutEnum.DEVICE }: { action: LogoutEnum }) {
    // console.log({ user });
    switch (action) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date();
        await user.save();

        await this.cacheService.del({
          key: await this.cacheService.keys({
            prefix: this.tokenService.userBaseRevokeTokenKey({ userId: payload.sub }),
          }),
        });
        break;

      default:
        await this.tokenService.createRevokeToken({ payload });
        break;
    }

    return;
  }
}

export const userService = new UserService();
