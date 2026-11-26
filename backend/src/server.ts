import { createApp } from './app';
import { connectDatabase } from './config/db';
import { cloudinaryEnabled, env } from './config/env';

async function main() {
  await connectDatabase(env.mongoUri);
  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[api] CampusFlow API listening on port ${env.port} (${env.nodeEnv})`);
    console.log(`[api] file storage: ${cloudinaryEnabled ? 'Cloudinary' : 'local disk (development only)'}`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(err.code === 'EADDRINUSE' ? `[api] port ${env.port} is already in use - stop the other server first` : err);
    process.exit(1);
  });
}

main().catch((err) => {
  console.error('[api] failed to start:', err.message);
  process.exit(1);
});
