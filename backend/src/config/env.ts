import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Load backend/.env by its absolute location (this file is src/config/env.ts or dist/config/env.js,
// so ../../.env is always backend/.env). This works whether the API is started from the project root,
// from backend/, or by a script. Real environment variables (e.g. the Render dashboard) take precedence.
export const envFilePath = path.resolve(__dirname, '..', '..', '.env');
export const envFileFound = fs.existsSync(envFilePath);
if (envFileFound) dotenv.config({ path: envFilePath, quiet: true });

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProd = nodeEnv === 'production';

export const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT ?? 5000),
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  mongoUri: process.env.MONGODB_URI ?? '',
  // In production a real secret is mandatory; in dev/test we fall back to a throwaway value.
  jwtSecret: isProd ? required('JWT_SECRET') : process.env.JWT_SECRET || 'dev-only-insecure-secret',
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
  if (env.jwtSecret.length < 32) warnings.push('JWT_SECRET is shorter than 32 characters - use a long random value.');
  if (!cloudinaryEnabled) {
    warnings.push('Cloudinary is not configured - uploaded images are stored on the server disk and LOST on every Render redeploy. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.');
  }
  return warnings;
}
