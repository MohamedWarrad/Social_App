import mongoose, { HydratedDocument } from "mongoose";

import { IUser } from "../../common/interface/user.interface.js";
import { AccountStatusEnum, GenderEnum, ProviderEnum, RoleEnum } from "../../common/enum/user.enum.js";
import { hash } from "../../common/security/hash.security.js";
import { encryption } from "../../common/security/encryption.security.js";

const userSchema = new mongoose.Schema<IUser>(
  {
    firstName: {
      type: String,
      minLength: 2,
      maxLength: 25,
      required: true,
    },
    lastName: {
      type: String,
      minLength: 2,
      maxLength: 25,
      required: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
    },
    password: {
      type: String,
      required: function (): boolean {
        return this.provider == ProviderEnum.SYSTEM;
      },
    },
    phone: String,
    DOB: Date,
    confirmEmail: Date,
    image: String,
    coverImage: [String],
    gender: {
      type: Number,
      enum: GenderEnum,
      default: GenderEnum.MALE,
    },
    friends: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    role: {
      type: Number,
      enum: RoleEnum,
      default: RoleEnum.USER,
    },
    changeCredentialsTime: Date,
    provider: {
      type: Number,
      enum: ProviderEnum,
      default: ProviderEnum.SYSTEM,
    },
    status: { type: Number, enum: AccountStatusEnum, default: AccountStatusEnum.ACTIVE },
    changeStatusAt: Date,
  },
  {
    timestamps: true,
    // virtuals: {
    //   username: {
    //     get() {
    //       return `${this.firstName} ${this.lastName}`;
    //     },
    //   },
    // },
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    autoIndex: true,
  },
);

userSchema
  .virtual("username")
  .set(function (value) {
    const [firstName, lastName] = value?.split(" ") || [];
    this.set({ firstName, lastName });
  })
  .get(function () {
    return `${this.firstName} ${this.lastName}`;
  });

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await hash(this.password);
  }

  if (this.isModified("phone")) {
    this.phone = await encryption(this.phone as string);
  }
});

userSchema.pre("findOne", function () {
  const query = this.getFilter();

  if (query.paranoid == false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ ...query, status: { $ne: AccountStatusEnum.ARCHIVE } });
  }
});

export const UserModel = mongoose.models.User || mongoose.model<IUser>("User", userSchema);

export type HUser = HydratedDocument<IUser>;
