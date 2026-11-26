/**
 * Removes credentials from text before it is logged.
 * - mongodb://user:pass@host  ->  mongodb://***:***@host
 * - the value of any known secret environment variable is replaced with ***
 */
const SECRET_ENV_KEYS = ['MONGODB_URI', 'JWT_SECRET', 'CLOUDINARY_API_SECRET', 'CLOUDINARY_API_KEY', 'ADMIN_PASSWORD', 'SEED_STUDENT_PASSWORD'];

export function redact(input: unknown): string {
  let text = input instanceof Error ? `${input.name}: ${input.message}` : String(input);
  text = text.replace(/(mongodb(?:\+srv)?:\/\/)[^@\s/]+@/gi, '$1***:***@');
  for (const key of SECRET_ENV_KEYS) {
    const value = process.env[key];
    if (value && value.length >= 6) text = text.split(value).join('***');
  }
  return text;
}

/** "mongodb+srv://cluster0.abcde.mongodb.net/campusflow" - host and database only, never credentials. */
export function describeMongoUri(uri: string): string {
  try {
    const u = new URL(uri);
    return `${u.protocol}//${u.host}${u.pathname === '/' ? '' : u.pathname}`;
  } catch {
    return '(unparseable MONGODB_URI)';
  }
}
