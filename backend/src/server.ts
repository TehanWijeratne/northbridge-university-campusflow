import { createApp } from './app';
import { connectDatabase } from './config/db';
import { cloudinaryEnabled, env } from './config/env';

async function main() {
  await connectDatabase(env.mongoUri);
  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[api] CampusFlow API listening on port ${env.port} (${env.nodeEnv})`);
    console.log(`[api] file storage: ${cloudinaryEnabled ? 'Cloudinary' : 'local disk (development only)'}`);
  });
}

main().catch((err) => {
  console.error('[api] failed to start:', err.message);
  process.exit(1);
});
