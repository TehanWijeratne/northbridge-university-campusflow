import bcrypt from 'bcryptjs';
import { Schema, model, type HydratedDocument, type Model } from 'mongoose';
import { ROLES, type Role } from '../config/constants';
import { fileSchema, toJSONOptions, type FileRef } from './common';

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: Role;
  studentId?: string;
  phone?: string;
  faculty?: string;
  avatar?: FileRef;
  isActive: boolean;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

interface IUserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

export type UserDoc = HydratedDocument<IUser, IUserMethods>;
type UserModel = Model<IUser, object, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ROLES, default: 'student' },
    // sparse: admins have no student ID, but student IDs must still be unique
    studentId: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    phone: { type: String, trim: true },
    faculty: { type: String, trim: true },
    avatar: fileSchema,
    isActive: { type: Boolean, default: true },
    // Embedded in every JWT; raising it invalidates all tokens issued before (logout, password change).
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

/** 12 salt rounds balances speed and security. */
export const BCRYPT_ROUNDS = 12;

// Hash the password whenever it is set or changed.
// A changed password also signs the account out everywhere else.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
  if (!this.isNew) this.tokenVersion = (this.tokenVersion ?? 0) + 1;
});

userSchema.method('comparePassword', function (this: UserDoc, candidate: string) {
  return bcrypt.compare(candidate, this.password);
});

export const User = model<IUser, UserModel>('User', userSchema);
