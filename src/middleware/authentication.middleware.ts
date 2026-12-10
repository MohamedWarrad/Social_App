import { NextFunction, Request, Response } from "express";
import { TokenTypeEnum } from "../common/enum/security.token.enum";
import { ForbiddenException, UnauthorizedException } from "../common/exception/domain.exception";
import { tokenService } from "../common/service/token.service";
import { RoleEnum } from "../common/enum/user.enum";

export const authentication = (tokenType = TokenTypeEnum.ACCESS) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { authorization } = req.headers;

    if (!authorization) throw new UnauthorizedException("Unauthorized Account");

    const [key, credential] = (authorization.split(" ") || []) as [string, string];
    // console.log({ key, credential });

    switch (key) {
      case "Basic":
        const [email, password] = Buffer.from(credential, "base64").toString()?.split(":") as [string, string];
        // console.log({ email, password });
        req.user = await tokenService.basicAuth({ email, password });
        break;

      case "Bearer":
        const { user, payload } = await tokenService.decodeToken({
          authorization: credential,
          tokenType,
        });
        req.user = user;
        req.payload = payload;
        break;

      default:
        next(
          new Error("Invalid authentication schema", {
            cause: { status: 400 },
          }),
        );
        break;
    }

    next();
  };
};

export const authorization = (accessRole: RoleEnum) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.user.role < accessRole) throw new ForbiddenException("Forbidden account");

    next();
  };
};

// export const authorization = (accessRoles) => {
//   return async (req, res, next) => {
//     if (!accessRoles.includes(req.user.role))
//       throw ForbiddenException("Forbidden account");

//     next();
//   };
// };
