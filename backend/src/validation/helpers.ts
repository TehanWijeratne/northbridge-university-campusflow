import { z } from 'zod';

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const time = z.string().regex(TIME_RE, { error: 'Use 24-hour time, e.g. 14:30' });

export const isoDate = z
  .string()
  .regex(DATE_RE, { error: 'Use the date format YYYY-MM-DD' })
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), { error: 'Invalid date' });

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, { error: 'Invalid id' });

/** multipart/form-data sends everything as strings - these helpers coerce safely. */
export const boolish = z.preprocess((v) => {
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return v;
}, z.boolean());

export const stringList = z.preprocess((v) => {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string') return v;
  const s = v.trim();
  if (s.startsWith('[')) {
    try {
      return JSON.parse(s);
    } catch {
      return v;
    }
  }
  return s === '' ? [] : s.split(',').map((x) => x.trim()).filter(Boolean);
}, z.array(z.string().trim().min(1)).max(20));

export const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{7,20}$/, { error: 'Enter a valid phone number' });

/** Treat "" from optional form fields as "not provided". */
export const optionalEmpty = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());
