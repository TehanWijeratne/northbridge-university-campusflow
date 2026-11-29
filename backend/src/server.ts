import mongoose from 'mongoose';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { checkProductionConfig, cloudinaryEnabled, env } from './config/env';
import { redact } from './utils/redact';

async function main() {
  console.log(`[api] starting CampusFlow API (NODE_ENV=${env.nodeEnv}, Node ${process.version})`);
  for (const w of checkProductionConfig()) console.warn(`[config] WARNING: ${w}`);

  await connectDatabase(env.mongoUri);
  const app = createApp();
  // Render injects PORT. Bind to 0.0.0.0 so the platform proxy (and phones on the LAN) can reach it.
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[api] listening on port ${env.port}`);
    console.log(`[api] file storage: ${cloudinaryEnabled ? 'Cloudinary' : 'local disk (development only)'}`);
    const cors = env.corsOrigins === '*' ? '* (development)' : env.corsOrigins.join(', ') || 'none (native app only)';
    console.log(`[api] CORS origins: ${cors}`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(err.code === 'EADDRINUSE' ? `[api] port ${env.port} is already in use - stop the other server first` : redact(err));
    process.exit(1);
  });

  // Render sends SIGTERM before replacing an instance: stop accepting requests, close the DB, exit.
  const shutdown = (signal: string) => {
    console.log(`[api] ${signal} received - shutting down`);
    server.close(() => {
      void mongoose.disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('[api] failed to start:', redact(err));
  process.exit(1);
});
