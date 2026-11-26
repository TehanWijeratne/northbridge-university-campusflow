import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from '../utils/ApiError';

/**
 * Validates and sanitises req.body against a Zod schema.
 * On success req.body is replaced with the parsed (typed, coerced, stripped) data.
 * On failure a 400 is returned with a per-field error map the mobile app can show under inputs.
 */
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || '_';
        if (!fields[key]) fields[key] = issue.message;
      }
      const first = Object.values(fields)[0] ?? 'Invalid input';
      throw ApiError.badRequest(first, fields);
    }
    req.body = result.data;
    next();
  };
}
