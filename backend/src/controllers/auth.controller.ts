import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { User, type UserDoc } from '../models/User';
import { deleteImage, uploadImage } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';
import { ok } from '../utils/http';
import { signToken } from '../utils/jwt';

function authResponse(user: UserDoc) {
  return { token: signToken({ sub: String(user._id), role: user.role, ver: user.tokenVersion ?? 0 }), user: user.toJSON() };
}

/** POST /api/auth/register - public sign-up. Always creates a STUDENT (admins cannot self-register). */
export async function register(req: Request, res: Response) {
  const { name, email, password, studentId, phone, faculty } = req.body;
  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists', { email: 'Email already registered' });
  }
  if (await User.exists({ studentId })) {
    throw ApiError.conflict('This student ID is already registered', { studentId: 'Student ID already registered' });
  }
  const user = await User.create({ name, email, password, studentId, phone, faculty, role: 'student' });
  ok(res, authResponse(user), 201, 'Welcome to CampusFlow!');
}

/** POST /api/auth/login - shared by students and administrators. */
export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password, so attackers cannot discover accounts.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated. Contact Student Affairs.');
  ok(res, authResponse(user), 200, `Welcome back, ${user.name.split(' ')[0]}`);
}

/** GET /api/auth/me */
export async function me(req: Request, res: Response) {
  ok(res, currentUser(req).toJSON());
}

/** PATCH /api/auth/me - update own profile (optional avatar upload). */
export async function updateMe(req: Request, res: Response) {
  const user = currentUser(req);
  const { name, phone, faculty } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (faculty !== undefined) user.faculty = faculty;
  if (req.file) {
    const old = user.avatar;
    user.avatar = await uploadImage(req.file, 'avatars');
    await deleteImage(old);
  }
  await user.save();
  ok(res, user.toJSON(), 200, 'Profile updated');
}

/** PATCH /api/auth/password */
export async function changePassword(req: Request, res: Response) {
  const user = await User.findById(currentUser(req)._id).select('+password');
  if (!user) throw ApiError.unauthorized();
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', { currentPassword: 'Incorrect password' });
  }
  user.password = req.body.newPassword;
  await user.save();
  ok(res, authResponse(user), 200, 'Password changed');
}

/**
 * POST /api/auth/logout - raises the account's token version, so this token (and any other
 * session of the same account) stops working immediately instead of at expiry.
 */
export async function logout(req: Request, res: Response) {
  await User.updateOne({ _id: currentUser(req)._id }, { $inc: { tokenVersion: 1 } });
  ok(res, null, 200, 'Signed out');
}
