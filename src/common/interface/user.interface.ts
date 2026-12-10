import { AccountStatusEnum, GenderEnum, ProviderEnum, RoleEnum } from "../enum/user.enum";

export interface IUser {
  status: AccountStatusEnum;
  changeStatusAt?: Date;
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  password: string;
  phone?: String;
  DOB?: string;
  confirmEmail?: string;
  image?: string;
  coverImage?: string[];
  gender: GenderEnum;
  role: RoleEnum;
  changeCredentialsTime?: Date;
  provider: ProviderEnum;
  createdAt?: string;
  updatedAt?: string;
}
