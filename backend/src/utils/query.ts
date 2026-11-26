/** Escape user input before using it inside a RegExp (prevents regex injection / ReDoS). */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Returns a trimmed non-empty string, or undefined. Express query values can be arrays/objects. */
export function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
}

/** Case-insensitive "contains" matcher for search boxes. */
export function containsRegex(term: string): RegExp {
  return new RegExp(escapeRegex(term), 'i');
}
