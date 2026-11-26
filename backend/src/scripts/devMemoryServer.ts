/**
 * Runs the API against a throwaway in-memory MongoDB pre-loaded with sample data.
 * Handy for trying CampusFlow before a MongoDB Atlas cluster is set up. Data is lost on exit.
 *
 *   npm run dev:memory
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { DEMO_STUDENT_PASSWORD, seedDatabase } from './seedData';

async function main() {
  const mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('campusflow'));
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const result = await seedDatabase({ adminEmail: 'admin@northbridge.edu', adminPassword });

  createApp().listen(env.port, '0.0.0.0', () => {
    console.log(`\n[dev:memory] CampusFlow API on http://localhost:${env.port}  (in-memory DB - data resets on restart)`);
    console.log(`[dev:memory] Admin:   ${result.admin} / ${adminPassword}`);
    console.log(`[dev:memory] Student: ${result.students[0]} / ${DEMO_STUDENT_PASSWORD}\n`);
  });

  const shutdown = async () => {
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
