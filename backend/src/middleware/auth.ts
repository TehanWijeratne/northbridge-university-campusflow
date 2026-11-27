import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../config/constants';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { verifyToken } from '../utils/jwt';

/** Verifies the "Authorization: Bearer <token>" header and loads the user (role and active flag come from the database, not the token). */
export async function protect(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized();

  let payload;
  try {
    payload = verifyToken(header.slice(7));
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or deactivated');
  // Signed out or password changed since this token was issued.
  if ((payload.ver ?? 0) !== (user.tokenVersion ?? 0)) throw ApiError.unauthorized('Your session has ended. Please sign in again.');

  req.user = user;
  next();
}

/** Role-based access control: only the listed roles may continue. Must run after `protect`. */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

export const adminOnly = authorize('admin');

export function currentUser(req: Request) {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}

export function isAdmin(req: Request) {
  return req.user?.role === 'admin';
}
