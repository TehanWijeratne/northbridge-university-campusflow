/**
 * Seeds the configured MongoDB (e.g. Atlas) with Northbridge University sample data.
 * WARNING: clears all CampusFlow collections first.   Usage: npm run seed -- --yes
 */
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { seedDatabase } from './seedData';

async function main() {
  if (!process.argv.includes('--yes')) {
    console.log('This will DELETE all existing CampusFlow data and load sample data.');
    console.log('Re-run with:  npm run seed -- --yes');
    process.exit(1);
  }
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) {
    console.error('Set ADMIN_PASSWORD (8+ characters) in .env before seeding.');
    process.exit(1);
  }
  // Demo students on a real (e.g. Atlas) database get a password you choose, not the public dev default.
  const studentPassword = process.env.SEED_STUDENT_PASSWORD;
  if (!studentPassword || studentPassword.length < 8) {
    console.error('Set SEED_STUDENT_PASSWORD (8+ characters) in .env before seeding - it becomes the password of every demo student.');
    process.exit(1);
  }
  await connectDatabase(env.mongoUri);
  const result = await seedDatabase({
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@northbridge.edu',
    adminPassword,
    adminName: process.env.ADMIN_NAME,
    studentPassword,
  });
  console.log(`\nAdmin login:    ${result.admin} / (ADMIN_PASSWORD from .env)`);
  console.log(`Student logins: ${result.students.join(', ')} / (SEED_STUDENT_PASSWORD from .env)`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
