import bcrypt from "bcrypt";
import { SALT } from "../../config/env.config";

export const hash = async (plaintext: string, salt_round: number = SALT, minor: "a" | "b" = "b"): Promise<string> => {
  const saltSignature = await bcrypt.genSalt(salt_round, minor);
  const cipherText = await bcrypt.hash(plaintext, saltSignature);
  return cipherText;
};

export const compare = async (plaintext: string, hashedValue: string): Promise<boolean> => {
  return await bcrypt.compare(plaintext, hashedValue);
};

/* 

//////////////////////////=================  bcrypt with argon2 CODE  =====================/////////////////////////


import { SALT } from "../../config/env.config.js";
import argon2 from "argon2";
import bcrypt from "bcrypt";
import { HashApproachEnum } from "../enum/security.enum.js";

export const hash = async ({
  plaintext,
  salt_round = SALT,
  minor = "b",
  approach = HashApproachEnum.BCRYPT,
} = {}) => {
  let cipherText = undefined;
  switch (approach) {
    case HashApproachEnum.BCRYPT:
      const saltSignature = await bcrypt.genSalt(salt_round, minor);
      cipherText = await bcrypt.hash(plaintext, saltSignature);
      break;

    case HashApproachEnum.ARGON2:
      cipherText = await argon2.hash(plaintext);
      break;

    default:
      break;
  }

  return cipherText;
};

export const compare = async (
  plaintext,
  hashedValue,
  approach = HashApproachEnum.BCRYPT,
) => {
  let match = false;
  switch (approach) {
    case HashApproachEnum.BCRYPT:
      match = await bcrypt.compare(plaintext, hashedValue);
      break;

    case HashApproachEnum.ARGON2:
      match = await argon2.verify(hashedValue, plaintext);
      break;

    default:
      break;
  }
  return match;
};



*/
