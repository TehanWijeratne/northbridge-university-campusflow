import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import path from 'node:path';
import { cloudinaryEnabled, env } from './config/env';
import { errorHandler, notFound } from './middleware/error';
import { apiRouter } from './routes';
import { IMAGE_EXTENSIONS, UPLOAD_DIR } from './services/storage.service';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export interface AppOptions {
  /** Refuse plain-HTTP requests (default: on in production). */
  requireHttps?: boolean;
  /** Allowed browser origins (default: from CORS_ORIGIN). */
  corsOrigins?: string[] | '*';
}

export function createApp({ requireHttps = env.isProd, corsOrigins = env.corsOrigins }: AppOptions = {}) {
  const app = express();

  app.set('trust proxy', 1); // Render sits behind a proxy - needed for correct client IPs (rate limiting)

  // Production only accepts HTTPS (Render terminates TLS and sets X-Forwarded-Proto; 'trust proxy'
  // makes req.secure read it). Plain-HTTP requests are refused rather than redirected, so a
  // misconfigured client fails loudly instead of having sent its token in clear text first.
  // The health check is exempt because the platform may probe it over the internal network, and
  // localhost is exempt so a production build can still be tried on this computer.
  if (requireHttps) {
    app.use((req, res, next) => {
      if (req.secure || req.path === '/api/health' || LOCAL_HOSTS.has(req.hostname)) return next();
      res.status(403).json({ success: false, message: 'HTTPS is required. Use the https:// address of the API.' });
    });
  }

  // helmet() also sends Strict-Transport-Security, so browsers stick to HTTPS after the first visit.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: corsOrigins === '*' ? true : corsOrigins.length > 0 ? corsOrigins : false }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (!env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  // Local image fallback (development only - production uses Cloudinary). Only image files are served,
  // and the headers stop a browser from ever treating one as a page or running anything in it.
  if (!cloudinaryEnabled) {
    // '.jpeg' is still served for files stored before extensions were derived from the MIME type.
    const imageExts = new Set([...Object.values(IMAGE_EXTENSIONS), '.jpeg']);
    app.use(
      '/uploads',
      (req, res, next) => (imageExts.has(path.extname(req.path).toLowerCase()) ? next() : res.status(404).end()),
      express.static(UPLOAD_DIR, {
        maxAge: '7d',
        dotfiles: 'deny',
        index: false,
        setHeaders(res) {
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
          res.setHeader('Content-Disposition', 'inline');
        },
      }),
    );
  }

  app.get('/', (_req, res) => {
    res.json({ name: 'CampusFlow API', university: 'Northbridge University', docs: '/api/health' });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      storage: cloudinaryEnabled ? 'cloudinary' : 'local-disk',
      environment: env.nodeEnv,
      time: new Date().toISOString(),
    });
  });

  app.use('/api', apiRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
