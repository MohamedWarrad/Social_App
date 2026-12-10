import { resolve } from "node:path";
import { config } from "dotenv";

export const NODE_ENV: string = process.env.NODE_ENV ?? "development";

config({ path: resolve(`.env.${NODE_ENV}`) });

export const PORT: number = parseInt(process.env.PORT ?? "9000");

// DB URI
export const DB_URI_LOCAL: string = process.env.DB_URI_LOCAL as string;
export const DB_URI_ATLAS: string = process.env.DB_URI_ATLAS as string;
export const REDIS_URI: string = process.env.REDIS_URI as string;

export const SALT: number = parseInt(process.env.SALT ?? "12");

export const ENCRYPTION_KEY: string = process.env.ENCRYPTION_KEY as string;

export const IV_LENGTH: number = parseInt(process.env.IV_LENGTH ?? "16") as number;

export const ACCESS_USER_TOKEN_SIGNTURE: string = process.env.ACCESS_USER_TOKEN_SIGNTURE as string;
export const ACCESS_ADMIN_TOKEN_SIGNTURE: string = process.env.ACCESS_ADMIN_TOKEN_SIGNTURE as string;

export const ACCESS_TOKEN_EXPIRES_IN: number = parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800") as number;

export const REFRESH_USER_TOKEN_SIGNTURE: string = process.env.REFRESH_USER_TOKEN_SIGNTURE as string;
export const REFRESH_ADMIN_TOKEN_SIGNTURE: string = process.env.REFRESH_ADMIN_TOKEN_SIGNTURE as string;

export const REFRESH_TOKEN_EXPIRES_IN: number = parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN ?? "31536000") as number;

// OAuth Client ID
export const WEB_CLIENT_IDS: string[] = process.env.WEB_CLIENT_IDS?.split(",") || [];

// NodeMailer
export const APP_EMAIL: string = process.env.APP_EMAIL as string;
export const APP_PASSWORD: string = process.env.APP_PASSWORD as string;

// Aplication Name
export const APPLICATION_NAME: string = process.env.APPLICATION_NAME as string;

// Social Media for send email
export const FACEBOOK: string = process.env.FACEBOOK as string;
export const INSTAGRAM: string = process.env.INSTAGRAM as string;
export const TWITTER: string = process.env.TWITTER as string;

// origins
export const ORIGINS: string[] = process.env.ORIGINS?.split(",") || [];

// S3
export const AWS_REGION = process.env.AWS_REGION as string;
export const BUCKET = process.env.BUCKET as string;
export const AWS_S3_ACCESS_KEY_ID = process.env.AWS_S3_ACCESS_KEY_ID as string;
export const AWS_S3_SECRET_KEY = process.env.AWS_S3_SECRET_KEY as string;
export const AWS_S3_EXPIRES_IN: number = parseInt(process.env.AWS_S3_EXPIRES_IN ?? "1800");
