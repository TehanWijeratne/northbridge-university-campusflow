/**
 * Client-side validation. Mirrors the backend Zod rules so users get instant feedback;
 * the server still validates everything (never trust the client).
 */
export type Rule = (value: string) => string | null;

export const rules = {
  required: (label = 'This field'): Rule => (v) => (v.trim() ? null : `${label} is required`),
  email: (): Rule => (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Enter a valid email address'),
  minLength: (n: number, label = 'This field'): Rule => (v) => (v.trim().length >= n ? null : `${label} must be at least ${n} characters`),
  password: (): Rule => (v) => {
    if (v.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Za-z]/.test(v)) return 'Password must contain a letter';
    if (!/\d/.test(v)) return 'Password must contain a number';
    return null;
  },
  phone: (optional = false): Rule => (v) => {
    if (optional && !v.trim()) return null;
    return /^\+?[\d\s-]{7,20}$/.test(v.trim()) ? null : 'Enter a valid phone number';
  },
  studentId: (): Rule => (v) => (/^NBU\d{6}$/i.test(v.trim()) ? null : 'Student ID must look like NBU240123'),
  staffId: (): Rule => (v) => (/^STF\d{4}$/i.test(v.trim()) ? null : 'Staff ID must look like STF0123'),
  number: (min: number, max: number, label = 'Value'): Rule => (v) => {
    const n = Number(v);
    if (v.trim() === '' || Number.isNaN(n)) return `${label} must be a number`;
    if (n < min) return `${label} must be at least ${min}`;
    if (n > max) return `${label} must be at most ${max}`;
    return null;
  },
  time: (): Rule => (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'Use 24-hour time, e.g. 14:30'),
};

/** Runs each field's rules; returns a map of the first error per field (empty map = valid). */
export function validate<T extends Record<string, string>>(values: T, schema: Partial<Record<keyof T, Rule[]>>) {
  const errors: Partial<Record<keyof T, string>> = {};
  for (const key of Object.keys(schema) as (keyof T)[]) {
    for (const rule of schema[key] ?? []) {
      const msg = rule(values[key] ?? '');
      if (msg) {
        errors[key] = msg;
        break;
      }
    }
  }
  return errors;
}

export const hasErrors = (e: object) => Object.keys(e).length > 0;
