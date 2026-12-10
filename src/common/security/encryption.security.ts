import crypto from "node:crypto";
import { ENCRYPTION_KEY, IV_LENGTH } from "../../config/env.config.js";
import { BadRequestException } from "../exception/domain.exception.js";
export const encryption = async (plaintext: string): Promise<string> => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipherIv = crypto.createCipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);
  let cipherText = cipherIv.update(plaintext, "utf-8", "hex");
  cipherText += cipherIv.final("hex");

  return `${iv.toString("hex")}::${cipherText}`;
};

export const decryption = async (cipherText: string): Promise<string> => {
  const [hexIV, encryptedData] = cipherText.split("::");

  if (!hexIV || !encryptedData) {
    throw new BadRequestException("Invalid cipher text");
  }
  // console.log({hexIV, encryptedData})

  const iv = Buffer.from(hexIV, "hex");
  const decipherIv = crypto.createDecipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);
  let plaintext = decipherIv.update(encryptedData, "hex", "utf-8");
  plaintext += decipherIv.final("utf-8");
  return plaintext;
};
