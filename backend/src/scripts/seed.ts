/**
 * Seeds the configured MongoDB (e.g. Atlas) with Northbridge University sample data.
 * WARNING: clears all CampusFlow collections first.   Usage: npm run seed -- --yes
 */
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { DEMO_STUDENT_PASSWORD, seedDatabase } from './seedData';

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
  await connectDatabase(env.mongoUri);
  const result = await seedDatabase({
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@northbridge.edu',
    adminPassword,
    adminName: process.env.ADMIN_NAME,
  });
  console.log(`\nAdmin login:    ${result.admin} / (ADMIN_PASSWORD from .env)`);
  console.log(`Student logins: ${result.students.join(', ')} / ${DEMO_STUDENT_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
