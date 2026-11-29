import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Load backend/.env by its absolute location (this file is src/config/env.ts or dist/config/env.js,
// so ../../.env is always backend/.env). This works whether the API is started from the project root,
// from backend/, or by a script. Real environment variables (e.g. the Render dashboard) take precedence.
export const envFilePath = path.resolve(__dirname, '..', '..', '.env');
export const envFileFound = fs.existsSync(envFilePath);
if (envFileFound) dotenv.config({ path: envFilePath, quiet: true });

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProd = nodeEnv === 'production';

export const MIN_JWT_SECRET_LENGTH = 32;

/**
 * The JWT signing secret. Outside automated tests there is no fallback: a missing or short secret
 * stops startup, because a default value committed to the repository would let anyone forge tokens.
 * Tests may use any value, or get a random one per process.
 */
export function resolveJwtSecret(environment: string, value: string | undefined): string {
  if (environment === 'test') return value || crypto.randomBytes(32).toString('hex');
  if (!value) {
    throw new Error(
      'JWT_SECRET is not set. Add a long random value to backend/.env (local) or the Render environment (production). ' +
        `Generate one with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`,
    );
  }
  if (value.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long. Use a long random value.`);
  }
  return value;
}

/** Comma-separated list -> trimmed, lower-cased, de-duplicated, empties dropped. */
export function parseList(value: string | undefined): string[] {
  return [...new Set((value ?? '').split(',').map((v) => v.trim().toLowerCase()).filter(Boolean))];
}

/**
 * Browser origins allowed by CORS. The native app sends no Origin header, so CORS only matters for
 * the web build. A wildcard is accepted in development only; in production '*' (or nothing) means
 * "no cross-origin browser access", and explicit origins must be listed.
 */
export function resolveCorsOrigins(environment: string, value: string | undefined): string[] | '*' {
  const list = parseList(value);
  if (environment !== 'production') return list.length === 0 || list.includes('*') ? '*' : list;
  return list.filter((o) => o !== '*');
}

export const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT ?? 5000),
  corsOrigins: resolveCorsOrigins(nodeEnv, process.env.CORS_ORIGIN),
  /** Only these email domains may self-register as students. */
  studentEmailDomains: parseList(process.env.STUDENT_EMAIL_DOMAINS ?? 'student.northbridge.edu'),
  mongoUri: process.env.MONGODB_URI ?? '',
  jwtSecret: resolveJwtSecret(nodeEnv, process.env.JWT_SECRET),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  // Only used for local-disk upload URLs. Render sets RENDER_EXTERNAL_URL automatically.
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT ?? 5000}`).replace(/\/$/, ''),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  },
};

export const cloudinaryEnabled = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret,
);

/** Startup sanity checks. Returns warnings; throws only for settings production cannot run without. */
export function checkProductionConfig(): string[] {
  const warnings: string[] = [];
  if (!env.isProd) return warnings;
  if (!env.mongoUri) throw new Error('MONGODB_URI is required in production (Render dashboard > your service > Environment).');
  if (parseList(process.env.CORS_ORIGIN).includes('*')) {
    warnings.push('CORS_ORIGIN=* is ignored in production. List the exact web origins that need access (the mobile app needs none).');
  }
  if (!cloudinaryEnabled) {
    warnings.push('Cloudinary is not configured - uploaded images are stored on the server disk and LOST on every Render redeploy. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.');
  }
  return warnings;
}
