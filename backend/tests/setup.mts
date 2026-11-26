import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app';
import { seedDatabase } from '../src/scripts/seedData';

export const app = createApp();
let mongo: MongoMemoryServer;

export const ADMIN = { email: 'admin@northbridge.edu', password: 'Admin@12345' };
export const STUDENT = { email: 'peter.jackson@student.northbridge.edu', password: 'Student@123' };
export const STUDENT2 = { email: 'aisha.rahman@student.northbridge.edu', password: 'Student@123' };

export async function startDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('campusflow-test'));
  await seedDatabase({ adminEmail: ADMIN.email, adminPassword: ADMIN.password, log: false });
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongo?.stop();
}

export async function login(creds: { email: string; password: string }) {
  const res = await request(app).post('/api/auth/login').send(creds);
  if (res.status !== 200) throw new Error(`login failed: ${res.body.message}`);
  return res.body.data.token as string;
}

export function dayOffset(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Tiny valid 1x1 PNG for upload tests. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
