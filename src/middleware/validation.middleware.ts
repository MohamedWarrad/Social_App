import { NextFunction, Request, Response } from "express";
import { LanguageEnum } from "../common/enum/security.token.enum";
import { BadRequestException } from "../common/exception/domain.exception";
import { ZodType } from "zod";

/*

// login schema
export const loginSchema = (lang: LanguageEnum) => {
  return z.strictObject({
    email: generalValidationFields.email(lang),
    password: generalValidationFields.password(lang),
  });
};

*/

// schema ==> validators.singup ==> singup()
type ValidationSchemaType = (lang: LanguageEnum) => ZodType;

export const validation = (schema: ValidationSchemaType) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // const lang = Number(req.headers["accept-language"] ?? LanguageEnum.EN);

    const lang = Number(req.headers["lang"] ?? LanguageEnum.EN);

    const validationResult = schema(lang).safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
      file: req.file,
      files: req.files,
    });

    if (!validationResult.success) {
      throw new BadRequestException("Validation Error", validationResult.error.issues);
    }
    req.validate = validationResult.data;
    next();
  };
};
