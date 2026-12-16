import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createDynamicCors } from './middleware/cors.js';
import { globalApiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import adminRoutes from './routes/admin.routes.js';
import superAdminRoutes from './routes/superAdmin.routes.js';

export function createApp() {
  const app = express();

  // Trust Render / Vercel reverse proxy headers (X-Forwarded-For, X-Forwarded-Host)
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
          connectSrc: ["'self'", 'https://api.cloudinary.com'],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
    })
  );

  app.use(createDynamicCors());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', globalApiLimiter);

  app.use('/', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/super-admin', superAdminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
