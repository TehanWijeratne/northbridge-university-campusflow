import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// dev:memory runs on a throwaway in-memory database, so when no JWT_SECRET is configured anywhere,
// a random one for this run is safe (tokens die with the process). Must be imported before config/env.
// Only devMemoryServer.ts imports this file; the production entry point (dist/server.js) never does.
const envFile = path.resolve(__dirname, '..', '..', '.env');
const fileEnv = fs.existsSync(envFile) ? dotenv.parse(fs.readFileSync(envFile)) : {};

if ((process.env.NODE_ENV ?? fileEnv.NODE_ENV) === 'production') {
  throw new Error('dev:memory is for local development only and must not run with NODE_ENV=production.');
}
if (!process.env.JWT_SECRET && !fileEnv.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
