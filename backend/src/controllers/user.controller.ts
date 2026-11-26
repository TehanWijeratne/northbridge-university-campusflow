import type { Request, Response } from 'express';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

/** GET /api/users?role=student&search= (admin) - used e.g. to pick a student for a payment. */
export async function listUsers(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  const role = str(req.query.role);
  const search = str(req.query.search);
  if (role) filter.role = role;
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ name: rx }, { email: rx }, { studentId: rx }];
  }
  const users = await User.find(filter).sort({ name: 1 }).limit(200);
  ok(res, users);
}

/** PATCH /api/users/:id/status (admin) - activate / deactivate a student account. */
export async function setUserStatus(req: Request, res: Response) {
  const user = await User.findById(param(req));
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') throw ApiError.badRequest('Administrator accounts cannot be deactivated here');
  user.isActive = Boolean(req.body.isActive);
  await user.save();
  ok(res, user, 200, user.isActive ? 'Account activated' : 'Account deactivated');
}
