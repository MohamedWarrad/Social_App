import { UserRepository } from "./../../common/repository/user.repository";
import { BadRequestException, ConflictRequestException, NotFoundException, TooManyRequestException } from "../../common/exception/domain.exception";
import { ConfirmEmailDto, LoginDto, ResendConfirmEmailDto, SignupDto } from "./dto/auth.dto";
import { cacheService, CacheService } from "../../common/service/cache.service";
import { compare, hash } from "../../common/security/hash.security";
import { encryption } from "../../common/security/encryption.security";
import { UserEmailKey, UserEmailTrialsKey } from "../../common/utils/email/send.email";
import { EmailSubjectEnum } from "../../common/enum/email.enum";
import { emailEvent } from "../../common/utils/email/email.event";
import { createOtpNumber } from "../../common/utils/otp";
import { ProviderEnum } from "../../common/enum/user.enum";
import { IUser } from "../../common/interface/user.interface";
import { JwtPayloadType, tokenService, TokenService } from "../../common/service/token.service";
import { ILoginResponse, ISignupWithGmailResponse } from "./entities/auth.entities";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { WEB_CLIENT_IDS } from "../../config/env.config";
import { HUser } from "../../DB/models/user.model";
import { notificationService, NotificationService } from "../../common/service/notification.service";

export class AuthenticationService {
  private userRepository: UserRepository;
  private cacheService: CacheService;
  private tokenService: TokenService;
  private client: OAuth2Client;
  private notificationService: NotificationService;
  constructor() {
    this.userRepository = new UserRepository();
    this.cacheService = cacheService;
    this.tokenService = tokenService;
    this.client = new OAuth2Client();
    this.notificationService = notificationService;
  }

  async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: WEB_CLIENT_IDS,
    });

    const payload = ticket.getPayload();

    if (!payload?.email_verified) {
      throw new BadRequestException("Fail to verify this google account");
    }

    return payload;
  }

  async signupWithGmail({ idToken }: { idToken: string }, issuer: string): Promise<ISignupWithGmailResponse> {
    const { email, picture, name } = await this.verifyGoogleAccount(idToken);

    const existAccount = await this.userRepository.findOne({ filter: { email: email as string } });
    if (existAccount) {
      if (existAccount.provider != ProviderEnum.GOOGLE) {
        throw new ConflictRequestException("Invalid login provider");
      }
      return { status: 200, data: await this.tokenService.createLoginCredentials({ user: existAccount, issuer }) };
    }

    const user = await this.userRepository.createOne({
      data: {
        email,
        username: name,
        image: picture,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      },
    });

    return { status: 201, data: await this.tokenService.createLoginCredentials({ user, issuer }) };
  }

  // send email OTP
  async sendEmailOtp({
    email,
    subject,
    expiresIn = 120,
    maxTrials = 3,
    blockInSeconds = 300,
    title,
  }: {
    email: string;
    subject: EmailSubjectEnum;
    expiresIn?: number;
    maxTrials?: number;
    blockInSeconds?: number;
    title?: string;
  }) {
    const existOTP_TTL = await this.cacheService.ttl({ key: UserEmailKey({ email, subject }) });

    if (existOTP_TTL > 0) {
      throw new ConflictRequestException(
        `Sorry we cannot create new OTP while existing one stil valid please try again later after ${existOTP_TTL}s`,
      );
    }

    const oldTrails = (await this.cacheService.get({ key: UserEmailTrialsKey({ email, subject }) })) ?? 0;
    if (oldTrails >= maxTrials) {
      throw new TooManyRequestException("Max OTP trials has been reached");
    }

    const code = createOtpNumber();
    await this.cacheService.set({
      // key: `User::${email}::${EmailSubjectEnum.CONFIRM_EMAIL}::OTP`,
      key: UserEmailKey({ email, subject }),
      value: await hash(code.toString()),
      ttl: expiresIn,
    });

    const currentTrials = await this.cacheService.incrBy({
      key: UserEmailTrialsKey({ email, subject }),
    });
    if (currentTrials == 3) {
      await this.cacheService.expire({
        key: UserEmailTrialsKey({ email, subject }),
        ttl: blockInSeconds,
      });
    }

    emailEvent.emit("sendEmail", {
      recipients: { to: email },
      subject,
      data: { code, title: title ?? subject },
    });
  }

  // signup
  async signup({ email, password, username, phone }: SignupDto["body"]): Promise<IUser> {
    const duplicatedAccount = await this.userRepository.findOne({
      filter: { email },
      options: { select: "email" },
    });
    if (duplicatedAccount)
      throw new ConflictRequestException("Email Exist", {
        duplicatedEmail: email,
        code: "EMAIL_CONFLICT",
      });

    const account = await this.userRepository.create({
      data: {
        email,
        // password: await hash(password),
        // phone: await encryption(phone),
        password,
        phone,
        username,
      },
    });

    await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL });

    return account;
  }

  // confirmEmail
  async confirmEmail({ email, otp }: ConfirmEmailDto): Promise<void> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: false },
      },
    });
    if (!account) throw new NotFoundException("Invalid account");

    const hashOtp = await this.cacheService.get({
      key: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }),
    });

    if (!hashOtp || !(await compare(otp, hashOtp))) {
      throw new ConflictRequestException("Invalid OTP");
    }

    account.confirmEmail = new Date() as unknown as string;
    await account.save();

    await this.cacheService.del({
      key: await this.cacheService.keys({
        prefix: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }),
      }),
    });

    return;
  }

  // resendConfirmEmail
  async resendConfirmEmail({ email }: ResendConfirmEmailDto): Promise<void> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: false },
      },
    });
    if (!account) throw new NotFoundException("Invalid account");

    await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL });

    return;
  }

  // login
  async login({ FCM, email, password }: LoginDto, issuer: string): Promise<ILoginResponse> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
      // options: { select: "password" },
    });

    if (!account) throw new NotFoundException("Invalid email or password");

    const comparePassword = await compare(password, account.password);
    if (!comparePassword) throw new NotFoundException("Invalid email or password");

    await this.notificationService.sendNotifications({
      tokens: await this.notificationService.getFCMs({ userId: account._id }),
      notification: {
        title: "Login success",
        body: "New Login",
      },
    });

    if (FCM) {
      await this.notificationService.addFCM({
        userId: account._id,
        FCM,
      });
    }

    return await this.tokenService.createLoginCredentials({ user: account, issuer });
  }

  // requestForgotPasswordCode
  async requestForgotPasswordCode({ email }: { email: string }) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });
    if (!account) throw new NotFoundException("Invalid account");

    await this.sendEmailOtp({ email, subject: EmailSubjectEnum.FORGOT_PASSWORD });

    return;
  }

  // verifyForgotPasswordCode
  async verifyForgotPasswordCode({ email, otp }: { email: string; otp: number }) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });
    if (!account) throw new NotFoundException("Invalid account");

    const hashOtp = await this.cacheService.get({
      key: UserEmailKey({ email, subject: EmailSubjectEnum.FORGOT_PASSWORD }),
    });

    if (!hashOtp || !(await compare(otp.toString(), hashOtp))) {
      throw new ConflictRequestException("Invalid OTP");
    }

    return account;
  }

  // resetForgotPassword
  async resetForgotPassword({ email, otp, password }: { email: string; otp: number; password: string }) {
    const account = await this.verifyForgotPasswordCode({ email, otp });
    // account.password = await hash(password);
    account.password = password;
    account.changeCredentialsTime = new Date(); // logout from all devices
    await account.save();

    const result = await Promise.all([
      this.cacheService.keys({
        prefix: UserEmailKey({
          email,
          subject: EmailSubjectEnum.FORGOT_PASSWORD,
        }),
      }),
      this.cacheService.keys({
        prefix: this.tokenService.userBaseRevokeTokenKey({ userId: account._id }),
      }),
    ]);

    await this.cacheService.del({ key: [...result[0], ...result[1]] });

    return;
  }
}

export default new AuthenticationService();
