import type { Request, Response } from 'express';
import type { Types } from 'mongoose';
import { ApiError } from './ApiError';

/** Fields that point at the administrator who created, reviewed or changed a record. */
const STAFF_REF_FIELDS = new Set(['createdBy', 'reviewedBy', 'changedBy']);

/**
 * Students never see administrators' account IDs. A staff reference is reduced to its display
 * name (e.g. "Posted by"), or removed when it was never expanded into one. Works on plain JSON.
 */
export function hideStaffIds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(hideStaffIds);
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    if (STAFF_REF_FIELDS.has(key)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && 'name' in v) {
        out[key] = { name: (v as { name: unknown }).name };
      }
      continue; // a bare ID (or null) is dropped
    }
    out[key] = hideStaffIds(v);
  }
  return out;
}

/** Consistent success envelope: { success: true, data, message? } */
export function ok(res: Response, data: unknown, status = 200, message?: string) {
  const isAdmin = (res.req as Request | undefined)?.user?.role === 'admin';
  // toJSON first (documents -> plain objects, ObjectIds -> strings), then strip for non-admins.
  const body = isAdmin || data == null ? data : hideStaffIds(JSON.parse(JSON.stringify(data)));
  return res.status(status).json({ success: true, ...(message ? { message } : {}), data: body });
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
