/**
 * Runs the API against a throwaway in-memory MongoDB pre-loaded with sample data.
 * Handy for trying CampusFlow before a MongoDB Atlas cluster is set up. Data is lost on exit.
 *
 *   npm run dev:memory
 */
import './devMemorySecret'; // must stay first: provides a per-run JWT secret before config/env loads
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import crypto from 'node:crypto';
import { seedDatabase } from './seedData';

async function main() {
  const mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('campusflow'));
  // Passwords come from .env when set (and are then never printed); otherwise a random one is
  // generated for this run only, so there is no fixed password anyone could rely on.
  const random = () => crypto.randomBytes(9).toString('base64url');
  const adminPassword = process.env.ADMIN_PASSWORD || random();
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || random();
  const result = await seedDatabase({ adminEmail: 'admin@northbridge.edu', adminPassword, studentPassword });
  const shown = (fromEnv: string | undefined, value: string, name: string) => (fromEnv ? `(${name} from .env)` : `${value}  (generated for this run)`);

  const server = createApp().listen(env.port, '0.0.0.0', () => {
    console.log(`\n[dev:memory] CampusFlow API on http://localhost:${env.port}  (in-memory DB - data resets on restart)`);
    console.log(`[dev:memory] Admin:   ${result.admin} / ${shown(process.env.ADMIN_PASSWORD, adminPassword, 'ADMIN_PASSWORD')}`);
    console.log(`[dev:memory] Student: ${result.students[0]} / ${shown(process.env.SEED_STUDENT_PASSWORD, studentPassword, 'SEED_STUDENT_PASSWORD')}\n`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(err.code === 'EADDRINUSE' ? `[api] port ${env.port} is already in use - stop the other server first` : err);
    process.exit(1);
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
