import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// dev:memory runs on a throwaway in-memory database, so when no JWT_SECRET is configured anywhere,
// a random one for this run is safe (tokens die with the process). Must be imported before config/env.
const envFile = path.resolve(__dirname, '..', '..', '.env');
const fromFile = fs.existsSync(envFile) ? dotenv.parse(fs.readFileSync(envFile)).JWT_SECRET : undefined;
if (!process.env.JWT_SECRET && !fromFile) process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
