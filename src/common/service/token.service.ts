import mongoose from "mongoose";
import { UserRepository } from "../repository/user.repository";
import { cacheService, CacheService } from "./cache.service";
import jwt, { JwtPayload, Secret, SignOptions } from "jsonwebtoken";
import {
  ACCESS_ADMIN_TOKEN_SIGNTURE,
  ACCESS_TOKEN_EXPIRES_IN,
  ACCESS_USER_TOKEN_SIGNTURE,
  REFRESH_ADMIN_TOKEN_SIGNTURE,
  REFRESH_TOKEN_EXPIRES_IN,
  REFRESH_USER_TOKEN_SIGNTURE,
} from "../../config/env.config";
import { RoleEnum } from "../enum/user.enum";
import { TokenTypeEnum } from "../enum/security.token.enum";
import { BadRequestException, NotFoundException, UnauthorizedException } from "../exception/domain.exception";
import { toObjectId } from "../utils/objectId";
import { HUser } from "../../DB/models/user.model";
import { randomUUID } from "node:crypto";
import { compare } from "../security/hash.security";

type UserIdType = mongoose.Types.ObjectId | string;
export type JwtPayloadType = JwtPayload & {
  sub: string;
  aud: number[];
  jti: string;
  iat: number;
};

export class TokenService {
  private readonly userRepository: UserRepository;
  private readonly cacheService: CacheService;
  constructor() {
    this.userRepository = new UserRepository();
    this.cacheService = cacheService;
  }

  userBaseKey({ userId }: { userId: UserIdType }): string {
    return `User::${userId.toString()}`;
  }

  userBaseRevokeTokenKey({ userId }: { userId: UserIdType }): string {
    return `${this.userBaseKey({ userId })}::Revoke_Token`;
  }

  userRevokeTokenKey({ userId, jti }: { userId: UserIdType; jti: string }): string {
    return `${this.userBaseRevokeTokenKey({ userId })}::${jti}`;
  }

  async generateToken({
    payload,
    options,
    secret = ACCESS_USER_TOKEN_SIGNTURE,
  }: {
    payload: string | Buffer | object;
    secret: Secret;
    options?: SignOptions;
  }): Promise<string> {
    return jwt.sign(payload, secret, options);
  }

  async verifyToken({ token = "", secret = ACCESS_USER_TOKEN_SIGNTURE }: { token: string; secret: Secret }): Promise<JwtPayloadType> {
    return jwt.verify(token, secret) as JwtPayloadType;
  }

  async getTokenSignatures({ role = RoleEnum.USER }: { role: RoleEnum }): Promise<{ accessSignature: string; refreshSignature: string }> {
    let signatures: { accessSignature: string; refreshSignature: string };

    switch (role) {
      case RoleEnum.ADMIN:
        signatures = { accessSignature: ACCESS_ADMIN_TOKEN_SIGNTURE, refreshSignature: REFRESH_ADMIN_TOKEN_SIGNTURE };
        break;

      default:
        signatures = { accessSignature: ACCESS_USER_TOKEN_SIGNTURE, refreshSignature: REFRESH_USER_TOKEN_SIGNTURE };
        break;
    }

    return signatures;
  }

  async getSignature({ tokenType = TokenTypeEnum.ACCESS, role = RoleEnum.USER }: { tokenType: TokenTypeEnum; role?: RoleEnum }): Promise<string> {
    const { accessSignature, refreshSignature } = await this.getTokenSignatures({ role });
    return tokenType == TokenTypeEnum.ACCESS ? accessSignature : refreshSignature;
  }

  async decodeToken({
    authorization,
    tokenType = TokenTypeEnum.ACCESS,
  }: {
    authorization: string;
    tokenType?: TokenTypeEnum;
  }): Promise<{ user: HUser; payload: JwtPayloadType }> {
    const decoded = jwt.decode(authorization) as JwtPayloadType;

    if (!decoded?.aud?.length) {
      throw new BadRequestException("missing token payload");
    }

    const payload = await this.verifyToken({
      token: authorization,
      secret: await this.getSignature({ tokenType, role: decoded.aud[0] as unknown as RoleEnum }),
    });
    if (!payload?.sub) throw new BadRequestException("missing token payload");

    if (await this.cacheService.exist({ key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }) })) {
      throw new UnauthorizedException("Expired login credentials");
    }

    const user = await this.userRepository.findById({ id: toObjectId(payload.sub) });

    if (!user) throw new NotFoundException("Invalid user");

    if ((user.changeCredentialsTime?.getTime() ?? 0) > payload.iat * 1000) {
      throw new UnauthorizedException("Expired login credentials");
    }

    return { user, payload };
  }

  async createLoginCredentials({
    user,
    //   options = {},
    issuer,
  }: {
    user: HUser;
    issuer: string;
  }): Promise<{ access_token: string; refresh_token: string }> {
    const { accessSignature, refreshSignature } = await this.getTokenSignatures({ role: user.role });

    const jwtid = randomUUID();

    const access_token = await this.generateToken({
      // payload: { sub: user._id },
      payload: {},
      secret: accessSignature,
      options: {
        //   ...options,
        subject: user.id,
        issuer,
        audience: [user.role as unknown as string],
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });
    const refresh_token = await this.generateToken({
      // payload: { sub: user._id },
      payload: {},
      secret: refreshSignature,
      options: {
        subject: user.id,
        issuer,
        audience: [user.role as unknown as string],
        expiresIn: REFRESH_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    // console.log({ accessSignature, refreshSignature });

    return { access_token, refresh_token };
  }

  async createRevokeToken({ payload }: { payload: JwtPayloadType }) {
    const now = Math.ceil(Date.now() / 1000);
    const refreshExpiresAt = payload.iat + REFRESH_TOKEN_EXPIRES_IN;
    const ttl = refreshExpiresAt - now;
    await this.cacheService.set({
      key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }),
      value: payload.jti,
      ttl,
    });
    return;
  }

  async basicAuth({ email, password }: { email: string; password: string }) {
    const user = await this.userRepository.findOne({ filter: { email } });

    if (!user) throw new NotFoundException("Invalid email or password");

    const comparePassword = await compare(password, user.password);
    if (!comparePassword) throw new NotFoundException("Invalid email or password");
    return user;
  }
}

export const tokenService = new TokenService();
