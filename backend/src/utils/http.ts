import type { Request, Response } from 'express';
import type { Types } from 'mongoose';
import { ApiError } from './ApiError';

/** Consistent success envelope: { success: true, data, message? } */
export function ok(res: Response, data: unknown, status = 200, message?: string) {
  return res.status(status).json({ success: true, ...(message ? { message } : {}), data });
}

type Ref = Types.ObjectId | { _id: Types.ObjectId } | string | null | undefined;

export function refId(ref: Ref): string {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  if ('_id' in ref) return String(ref._id);
  return String(ref);
}

/** Students may only touch their own records; admins may touch any. */
export function assertOwnerOrAdmin(req: Request, owner: Ref) {
  if (req.user?.role === 'admin') return;
  if (refId(owner) !== String(req.user?._id)) throw ApiError.notFound();
}

/** Route params are always strings in Express; this narrows the type. */
export function param(req: Request, name = 'id'): string {
  const v = req.params[name];
  return Array.isArray(v) ? v[0] : String(v ?? '');
}
