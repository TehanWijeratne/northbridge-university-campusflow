/**
 * Creates (or resets the password of) an administrator account.
 * Admin accounts can ONLY be created this way - there is no public admin sign-up endpoint.
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run create-admin
 */
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD ?? '';
  const name = process.env.ADMIN_NAME ?? 'Campus Administrator';
  if (!email || password.length < 8) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env or the environment.');
    process.exit(1);
  }
  await connectDatabase(env.mongoUri);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.password = password;
    existing.isActive = true;
    await existing.save();
    console.log(`Updated existing account ${email} -> admin (password reset).`);
  } else {
    await User.create({ name, email, password, role: 'admin' });
    console.log(`Created administrator ${email}.`);
  }
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
