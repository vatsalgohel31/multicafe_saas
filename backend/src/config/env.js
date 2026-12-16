import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requireSecret(name, fallback) {
  const val = process.env[name];
  if (val && val.length >= 32) return val;
  if (isProd) {
    throw new Error(`FATAL: ${name} must be configured with at least 32 characters in production.`);
  }
  return fallback;
}

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT || 4000),
  appRegion: process.env.APP_REGION || 'eu-central-1',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtAccessSecret: requireSecret(
    'JWT_ACCESS_SECRET',
    'dev-only-jwt-access-secret-change-in-production-64-chars-minimum-0123456789'
  ),
  jwtAccessTtl: process.env.JWT_ACCESS_TTL || '15m',
  jwtRefreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS || 7),
  bcryptRounds: Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12)),
  cookieDomain: process.env.COOKIE_DOMAIN?.trim() || undefined,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  gdprHashPepper: requireSecret(
    'GDPR_HASH_PEPPER',
    'dev-only-gdpr-hash-pepper-change-in-production-32-chars-min'
  ),
  retentionCronIntervalHours: Number(process.env.RETENTION_CRON_INTERVAL_HOURS || 24),
};
